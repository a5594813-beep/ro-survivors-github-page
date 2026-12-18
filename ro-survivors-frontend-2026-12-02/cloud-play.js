const renewMs = 25000;
// Start the local timeout at request dispatch and pause before the server's 60s limit.
const playMs = 58000;
const handoffGraceMs = 4200;

export function createCloudPlay({getClient, storageKey, label, setPlayBlocked, retry, exit, flush, confirmedImports, onLeaseChange, onFriend, onGuild}) {
  const dialog = document.getElementById("cloud-device");
  const again = dialog.querySelector("#cloud-device-retry");
  const leave = dialog.querySelector("#cloud-device-exit");
  const takeover = dialog.querySelector("#cloud-device-takeover");
  const key = storageKey + ":device";
  // A fresh document owns a distinct device ID, even when a tab was duplicated.
  const device = crypto.randomUUID();
  const leaseMarker = key + ":closed-tab-recovery:";
  const lockName = id => key + ":page:" + id;
  let closed = false, ownsPageLock = false, unlockPage;
  const pageLockReady = navigator.locks ? new Promise(resolve => {
    void navigator.locks.request(lockName(device), lock => {
      ownsPageLock = Boolean(lock) && !closed;
      resolve(ownsPageLock);
      if (ownsPageLock) return new Promise(done => { unlockPage = done; });
    }).catch(() => resolve(false));
  }) : Promise.resolve(false);

  function readMarker(owner) {
    try { return JSON.parse(localStorage.getItem(leaseMarker + owner) || "null"); }
    catch { return null; }
  }
  function rememberLease(owner, token) {
    if (!ownsPageLock || closed) return;
    try { localStorage.setItem(leaseMarker + owner, JSON.stringify({device, token})); }
    catch {} // Browser storage may be disabled; ordinary expiry remains available.
  }
  function forgetLease(owner, old) {
    try {
      const current = readMarker(owner);
      if (current?.device === old.device && current?.token === old.token) localStorage.removeItem(leaseMarker + owner);
    } catch {}
  }
  async function recoverClosedTab(identity) {
    if (!await pageLockReady || closed || player !== identity || lease) return;
    const old = readMarker(identity.owner);
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuid.test(old?.device) || !uuid.test(old?.token) || old.device === device) return;
    // Only the browser's lock manager can establish that the previous document
    // is gone. A hidden or background tab keeps its lock and cannot be displaced.
    await navigator.locks.request(lockName(old.device), {ifAvailable: true}, async lock => {
      if (!lock || closed || player !== identity) return;
      const current = readMarker(identity.owner);
      if (current?.device !== old.device || current?.token !== old.token) return;
      const {error} = await getClient().rpc("ro_cloud_release", {p_lease: old.token});
      // The original RPC checks the authenticated owner, session and exact token.
      // It cannot touch a different session or a newer lease.
      if (!error) forgetLease(identity.owner, old);
    }).catch(() => {});
  }
  let player, lease, expires = 0, nextCheck = 0, timer, pending;
  let reason;
  let channel, incoming, outgoing, waitTimer, completed;

  function transferring() {
    return Boolean(incoming || outgoing || reason === "deviceMoved");
  }

  function render() {
    if (!reason) return;
    dialog.querySelector("h2").textContent = label("deviceTitle");
    dialog.querySelector("p").textContent = label(flush && reason === "deviceLocked" ? "handoffOffer" : reason);
    again.textContent = label(reason === "deviceReload" ? "returnTitle" : "retry");
    leave.textContent = label("signOut");
    again.hidden = ["deviceMoved", "handoffSaving", "handoffWait", "handoffFallback"].includes(reason);
    again.disabled = leave.disabled = ["syncBusy", "handoffWait", "handoffSaving"].includes(reason);
    takeover.hidden = !flush || !["deviceLocked", "deviceMoved", "handoffFallback"].includes(reason);
    takeover.textContent = label(reason === "handoffFallback" ? "takeCloud" : "takeOver");
    again.classList.toggle("primary", takeover.hidden);
  }

  function block(key) {
    reason = key;
    setPlayBlocked(true);
    if (!dialog.open) dialog.showModal();
    render();
  }

  function unblock() {
    reason = undefined;
    if (dialog.open) dialog.close();
    setPlayBlocked(false);
  }

  function valid() {
    return !closed && Boolean(lease) && Date.now() < expires;
  }

  function lose(key) {
    clearTimeout(timer);
    lease = undefined;
    nextCheck = Date.now() + (key === "deviceLocked" ? 4000 : 15000);
    onLeaseChange?.();
    block(key);
  }

  function clearTransfer() {
    clearTimeout(waitTimer);
    incoming = outgoing = undefined;
  }

  async function signal(action, requestId, token = null) {
    const {data, error} = await getClient().rpc("ro_cloud_handoff", {
      p_action: action, p_device: device, p_request: requestId, p_lease: token,
    });
    if (error) throw error;
    return data;
  }

  // The socket is a wake-up signal. Only a fresh server claim can start play.
  async function acquire() {
    const identity = player;
    // The HTTP response and the socket notification can arrive in either order.
    completed = outgoing ?? incoming;
    clearTransfer();
    block("syncBusy");
    await retry();
    if (identity === player && reason === "syncBusy") block("deviceOffline");
  }

  async function takeOver(action) {
    if (!player || incoming) return;
    if (action === "request") {
      if (outgoing) return;
      outgoing = crypto.randomUUID();
    }
    const id = outgoing;
    if (!id) return;
    clearTimeout(waitTimer);
    block("handoffWait");
    try {
      const result = await signal(action, id);
      if (outgoing !== id) return;
      if (result === "available" || result === "moved") return acquire();
      if (result !== "waiting") {
        clearTransfer();
        block(result === "busy" ? "handoffBusy" : "deviceLocked");
        return;
      }
      if (action !== "status") {
        // Check once for a missed acknowledgement before offering a forced switch.
        waitTimer = setTimeout(() => {
          if (outgoing === id) void takeOver("status");
        }, handoffGraceMs);
        return;
      }
      block("handoffFallback");
      waitTimer = setTimeout(() => {
        if (outgoing === id) {
          clearTransfer();
          block("deviceLocked");
        }
      }, 14000);
    } catch {
      if (outgoing === id) {
        clearTransfer();
        block("deviceOffline");
      }
    }
  }

  function displaced() {
    completed = incoming;
    clearTransfer();
    lose("deviceMoved");
  }

  async function prepare(identity, id) {
    if (player !== identity || !valid() || reason || transferring() || !id) return;
    const token = lease;
    try {
      if (await signal("check", id, token) !== "ready") return;
      if (player !== identity || token !== lease || !valid() || reason || transferring()) return;
      incoming = id;
      block("handoffSaving");
      const saved = await flush();
      if (incoming !== id || player !== identity) return;
      if (!saved) {
        clearTransfer();
        if (valid() && reason === "handoffSaving") unblock();
        return;
      }
      if (token === lease && await signal("finish", id, token) === "moved") {
        if (incoming === id) displaced();
        return;
      }
    } catch {
      // A lost response may mean ownership already moved. Check before resuming.
    }
    if (incoming === id && player === identity) await acquire();
  }

  function listen(identity) {
    if (player !== identity) return;
    let joined = false;
    channel = getClient().channel("ro-play:" + identity.owner, {config: {private: true}});
    if (onGuild) channel.on("broadcast", {event: "guild"}, ({payload}) => {
      if (player === identity && valid() && !transferring()) onGuild(payload?.kind);
    });
    if (onFriend) channel.on("broadcast", {event: "friend"}, ({payload}) => {
      if (player === identity && valid() && !transferring()) onFriend(payload);
    });
    channel.on("broadcast", {event: "prepare"}, ({payload}) => {
      if (flush) void prepare(identity, payload?.request);
    }).on("broadcast", {event: "moved"}, ({payload}) => {
      if (player !== identity || !payload?.request || payload.request === completed) return;
      if (outgoing === payload.request) void acquire();
      else if (incoming === payload.request) displaced();
      else if (valid() && !transferring()) void claim().catch(() => {});
    }).subscribe(status => {
      if (player !== identity || status !== "SUBSCRIBED") return;
      if (joined && valid() && !transferring()) onGuild?.("reconnect");
      if (joined && valid() && !transferring()) void claim().catch(() => {});
      joined = true;
    });
  }

  function reset(owner) {
    clearTimeout(timer);
    clearTransfer();
    completed = undefined;
    if (channel) {
      void getClient().removeChannel(channel);
      channel = undefined;
    }
    player = owner ? {owner} : null;
    pending = lease = undefined;
    nextCheck = expires = 0;
    if (owner) block("syncBusy");
    else unblock();
    // Wait for the Supabase Auth callback to release its session lock.
    if (owner && (flush || onFriend || onGuild)) {
      const identity = player;
      setTimeout(() => listen(identity), 0);
    }
  }

  async function request(identity) {
    if (closed || !identity) return;
    if (!lease) await recoverClosedTab(identity);
    if (closed || player !== identity) return;
    const started = Date.now();
    const previous = lease;
    try {
      const {data, error} = await getClient().rpc("ro_cloud_claim", {p_device: device, p_previous: previous ?? null});
      if (closed || player !== identity || previous !== lease) return;
      if (error) throw error;
      if (data.locked) {
        if (flush && lease) return displaced();
        return lose("deviceLocked");
      }
      if (!data.lease_id || Date.now() >= started + playMs) throw new Error("Missing or expired play lease");
      lease = data.lease_id;
      rememberLease(identity.owner, lease);
      nextCheck = started + renewMs;
      expires = started + playMs;
      if (lease !== previous) onLeaseChange?.();
      clearTimeout(timer);
      timer = setTimeout(() => {
        lose("deviceOffline");
        if (document.visibilityState === "visible" && navigator.onLine) retry();
      }, expires - Date.now());
      return data.head;
    } catch (error) {
      if (player === identity && previous === lease) {
        nextCheck = Date.now() + 8000;
        if (!valid()) lose("deviceOffline");
      }
      throw error;
    }
  }

  function claim() {
    if (!pending) {
      const job = request(player).finally(() => {
        if (pending === job) pending = undefined;
      });
      pending = job;
    }
    return pending;
  }

  async function commit(revision, save, manual = false, restoreRevision = null) {
    if (!valid()) {
      lose("deviceOffline");
      throw new Error("Play lease expired");
    }
    const token = lease;
    const args = {p_lease: token, p_revision: revision ?? null, p_save: save};
    const replace = confirmedImports && manual && revision && !restoreRevision;
    const {data, error} = replace
      ? await getClient().rpc("ro_cloud_replace", args)
      : await getClient().rpc("ro_cloud_commit", {...args, p_manual: manual, p_restore: restoreRevision});
    if (error) throw error;
    if (token !== lease) throw new Error("Play lease changed");
    if (data.locked) {
      if (flush) displaced();
      else lose("deviceLocked");
      throw new Error("Play lease lost");
    }
    return data.conflict ? null : data;
  }

  async function release() {
    if (lease && player && navigator.onLine) {
      const owner = player.owner, token = lease;
      try {
        const {error} = await getClient().rpc("ro_cloud_release", {p_lease: token});
        if (!error) forgetLease(owner, {device, token});
      } catch {
        // The short expiry also handles tab closure and lost connections.
      }
    }
  }

  // While the focused login field is being replaced, Escape can target the
  // document instead of the modal. Do not open game options behind it.
  window.addEventListener("keydown", event => {
    if (dialog.open && event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  dialog.oncancel = event => event.preventDefault();
  dialog.onkeydown = event => event.stopPropagation();
  again.onclick = () => {
    if (reason === "deviceReload") return location.reload();
    clearTransfer();
    retry();
  };
  takeover.onclick = () => takeOver(reason === "handoffFallback" ? "force" : "request");
  leave.onclick = exit;
  window.addEventListener("pagehide", () => {
    closed = true;
    clearTimeout(timer);
    clearTransfer();
    if (player) setPlayBlocked(true);
    ownsPageLock = false;
    unlockPage?.();
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted && closed) location.reload();
  });
  window.addEventListener("ro-lang", render);
  document.addEventListener("visibilitychange", () => {
    if (player && !valid() && !dialog.open) block("deviceOffline");
  });
  return {
    reset, claim, commit, release, valid, transferring,
    friendLease: () => valid() && !transferring() ? lease : null,
    due: () => Date.now() >= nextCheck,
    blocked: () => dialog.open,
    offline: () => { if (!valid()) lose("deviceOffline"); },
    ready: failed => {
      if (!valid() || !reason || reason === "deviceReload" || transferring()) return;
      if (failed) block("deviceOffline");
      else unblock();
    },
    reload: () => block("deviceReload"),
  };
}
