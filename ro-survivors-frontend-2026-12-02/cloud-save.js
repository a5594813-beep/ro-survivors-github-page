import {progressDigest, reconcileProgress, sameProgress} from "./cloud-save-sync.js";
import {installGuilds} from "./standalone-guilds.js";
import {installGameFriends} from "./standalone-friends.js";
import {createCloudPlay} from "./cloud-play.js?rev=R12";

const minPasswordLength = 8;
const copy = {
  privatePreview: ["Prueba privada: inicia sesión con tu cuenta de prueba; el registro y la recuperación por correo aún no están disponibles.", "Private preview: sign in with your test account. Registration and email recovery are not yet available.", "私人測試：請使用已建立的測試帳號登入。自助註冊與郵件重設密碼暫未開放。", "Teste privado: entre com sua conta de teste. Registro e recuperação por e-mail ainda não estão disponíveis.", "プライベートテスト：テストアカウントでログインしてください。登録とメール復旧はまだ利用できません。"],
  handoffOffer: ["Otra sesión está activa. Al continuar aquí, se pausará el otro dispositivo para guardar el progreso.", "Another device is playing. Taking over will pause it and request one last save.", "帳號正在其他裝置或分頁遊玩。接管時會先暫停原裝置，請它儲存最新進度。", "Há outra sessão ativa. Ao continuar aqui, o outro aparelho pausará para salvar o progresso.", "他の端末でプレイ中です。引き継ぐと、その端末を一時停止して最新の進行状況を保存します。"],
  takeOver: ["Continuar aquí", "Take over here", "在此裝置接管", "Continuar aqui", "この端末に引き継ぐ"],
  handoffWait: ["Esperando el último guardado…", "Waiting for the other device to save…", "正在等原裝置儲存進度…", "Aguardando o outro dispositivo salvar…", "他の端末の保存を待っています…"],
  handoffSaving: ["Guardando antes de cambiar de dispositivo…", "Saving before switching devices…", "正在儲存進度，準備切換裝置…", "Salvando antes de trocar de dispositivo…", "端末の切り替え前に保存しています…"],
  handoffFallback: ["No se confirmó el último guardado. Si continúas desde la nube, podría faltar el progreso reciente.", "The last save was not confirmed. Continuing from the cloud may miss recent progress.", "尚未收到原裝置的存檔確認。從雲端接管可能會少掉最後一段尚未同步的進度。", "O último salvamento não foi confirmado. O progresso recente pode faltar ao continuar da nuvem.", "元の端末での保存を確認できません。クラウドから続けると直近の進行状況が反映されない場合があります。"],
  takeCloud: ["Usar la nube", "Continue from cloud", "從雲端接管", "Usar a nuvem", "クラウドから続ける"],
  handoffBusy: ["Otro cambio está en curso. Inténtalo de nuevo en unos segundos.", "Another transfer is in progress. Retry in a few seconds.", "另一台裝置正在接管，請稍後重試。", "Outra transferência está em andamento. Tente novamente em instantes.", "別の引き継ぎが進行中です。しばらくしてから再試行してください。"],
  deviceMoved: ["El juego se pausó porque otro dispositivo tomó el control.", "Play paused. Another device took over this account.", "帳號已由另一台裝置接管，這裡的遊戲已暫停。", "Jogo pausado. Outro dispositivo assumiu esta conta.", "別の端末で引き継いだため、プレイを一時停止しました。"],
  deviceTitle: ["Sesión de juego", "Play session", "遊玩裝置", "Sessão de jogo", "プレイ端末"],
  deviceLocked: ["Esta cuenta está en uso. Cierra sesión en el otro dispositivo o espera hasta 60 s después de cerrarlo.", "This account is in use. Sign out on the other device or wait up to 60 seconds after closing the game there.", "此帳號正在其他裝置或分頁遊玩。請先在那邊登出，或關閉遊戲後等候最多 60 秒。", "Conta em uso. Saia no outro dispositivo ou aguarde até 60 s após fechar o jogo.", "別の端末またはタブでプレイ中です。ログアウトするか、ゲームを閉じて最大60秒お待ちください。"],
  deviceOffline: ["Juego en pausa. Vuelve a conectarte para confirmar el dispositivo.", "Play paused. Reconnect to confirm this device.", "遊戲已暫停，請重新連線以確認遊玩裝置。", "Jogo pausado. Reconecte para confirmar o dispositivo.", "一時停止中です。再接続して端末を確認してください。"],
  deviceReload: ["El progreso ha cambiado. Vuelve al título para comparar partidas.", "Progress changed on another device. Return to the title to compare saves.", "其他裝置已有新進度。請回到首頁比對存檔。", "O progresso mudou. Volte à tela inicial para comparar os saves.", "他の端末で進行状況が変わりました。タイトルに戻りセーブを確認してください。"],
  returnTitle: ["Volver al título", "Return to title", "回到首頁", "Voltar ao início", "タイトルへ"],
  retry: ["Reintentar", "Retry", "重試", "Tentar novamente", "再試行"],
  cloudHistory: ["Historial en la nube", "Cloud history", "雲端歷史備份", "Histórico na nuvem", "クラウド履歴"],
  noHistory: ["Aún no hay copias anteriores.", "No earlier backups yet.", "目前還沒有較早的雲端備份。", "Ainda não há backups anteriores.", "以前のバックアップはありません。"],
  previewVersion: ["Ver", "Preview", "預覽", "Visualizar", "プレビュー"],
  historyWarning: ["Se guardarán ambas partidas antes de reemplazarlas por esta versión.", "The current local and cloud saves will be backed up before this version replaces both.", "系統會先備份目前的本機和雲端存檔，再將兩者還原到這個版本。", "Os saves local e na nuvem serão salvos antes de restaurar esta versão em ambos.", "端末とクラウドのセーブをバックアップ後、両方をこのバージョンに戻します。"],
  restoreVersion: ["Restaurar versión", "Restore version", "還原此版本", "Restaurar versão", "この版に戻す"],
  restoredVersion: ["Versión restaurada en este dispositivo y en la nube.", "Version restored on this device and in the cloud.", "已還原本機與雲端存檔。", "Versão restaurada no dispositivo e na nuvem.", "端末とクラウドに復元しました。"],
  title: ["Partida en la nube", "Cloud save", "雲端存檔", "Save na nuvem", "クラウドセーブ"],
  accountTabs: ["Opciones de entrada", "Play and account", "遊玩與帳號", "Jogo e conta", "プレイとアカウント"],
  guestTab: ["Invitado", "Guest", "訪客", "Convidado", "ゲスト"],
  registerTab: ["Registro", "Register", "註冊", "Cadastro", "新規登録"],
  signedInAs: ["Sesión iniciada con {email}", "Signed in as {email}", "已登入 {email}", "Sessão iniciada como {email}", "{email} でログイン中"],
  signedIn: ["Sesión iniciada", "Signed in", "已登入", "Conectado", "ログイン中"],
  register: ["Crear cuenta", "Create account", "註冊帳號", "Criar conta", "新規登録"],
  registerCode: ["Confirmar registro", "Confirm registration", "驗證並註冊", "Confirmar cadastro", "登録を確認"],
  registerSent: ["Busca el código de registro en {email}.", "Check {email} for your registration code.", "請至 {email} 收取註冊驗證碼。", "Confira o código de cadastro em {email}.", "{email} に届いた登録用確認コードを入力してください。"],
  alreadyRegistered: ["Este correo ya está registrado. Inicia sesión o elige «Olvidé mi contraseña».", "This email is already registered. Sign in or select “Forgot password”.", "此信箱已註冊，請登入或使用「忘記密碼」。", "Este e-mail já está cadastrado. Entre ou selecione “Esqueci minha senha”.", "登録済みのメールアドレスです。ログインするか「パスワードを忘れた場合」を選んでください。"],
  resend: ["Reenviar código", "Resend code", "重新寄送", "Reenviar código", "コードを再送"],
  resendWait: ["Reenviar en {seconds} s", "Resend in {seconds}s", "重新寄送（{seconds} 秒）", "Reenviar em {seconds} s", "再送まであと{seconds}秒"],
  enterCode: ["Ingresar código", "Enter code", "輸入驗證碼", "Inserir código", "コードを入力"],
  registerError: ["No se pudo iniciar el registro. Comprueba tus datos o inicia sesión si ya tienes cuenta.", "Couldn't start registration. Check your details or sign in if you already have an account.", "無法開始註冊。請檢查輸入資料，已有帳號則可直接登入。", "Não foi possível iniciar o cadastro. Confira seus dados ou entre se já tiver conta.", "登録を開始できませんでした。入力内容を確認するか、既存のアカウントでログインしてください。"],
  loginEntry: ["Entrar / Partida en la nube", "Sign in / Cloud save", "登入／雲端存檔", "Entrar / Save na nuvem", "ログイン／クラウドセーブ"],
  close: ["Cerrar", "Close", "關閉", "Fechar", "閉じる"],
  friends: ["Amigos", "Friends", "好友", "Amigos", "フレンド"],
  cancel: ["Cancelar", "Cancel", "取消", "Cancelar", "キャンセル"],
  email: ["Correo electrónico", "Email", "電子郵件", "E-mail", "メールアドレス"],
  code: ["Código de verificación", "Verification code", "驗證碼", "Código de verificação", "確認コード"],
  send: ["Enviar código", "Send code", "寄送驗證碼", "Enviar código", "コードを送信"],
  signIn: ["Entrar", "Sign in", "登入", "Entrar", "ログイン"],
  verify: ["Verificar código", "Verify code", "確認驗證碼", "Verificar código", "コードを確認"],
  password: ["Contraseña", "Password", "密碼", "Senha", "パスワード"],
  confirmPassword: ["Repite la contraseña", "Confirm password", "再次輸入密碼", "Confirme a senha", "パスワードを再入力"],
  backToLogin: ["Volver al inicio de sesión", "Back to sign in", "返回登入", "Voltar para o login", "ログインに戻る"],
  playGame: ["Jugar", "Start playing", "開始遊玩", "Jogar", "ゲーム開始"],
  enterTown: ["Grupo y chat en la Puerta Sur", "South Gate party chat", "南門組隊聊天", "Grupo e chat no Portão Sul", "南門でパーティーチャット"],
  rememberAccount: ["Recordar cuenta", "Remember account", "記住帳號", "Lembrar conta", "アカウントを記憶"],
  forgotPassword: ["Olvidé mi contraseña", "Forgot password", "忘記密碼", "Esqueci minha senha", "パスワードを忘れた場合"],
  passwordSettings: ["Configurar contraseña", "Set or change password", "設定／更改密碼", "Definir ou alterar senha", "パスワードの設定・変更"],
  savePassword: ["Guardar contraseña", "Save password", "儲存密碼", "Salvar senha", "パスワードを保存"],
  checkEmail: ["Verifica {email} para cambiar la contraseña.", "Verify {email} to set or change your password.", "請驗證 {email}，再設定或更改密碼。", "Verifique {email} para definir ou alterar a senha.", "パスワードの設定・変更には {email} の確認が必要です。"],
  sharedPassword: ["La nueva contraseña también se aplicará a los demás servicios que usan esta cuenta.", "The new password will also apply to other services that use this account.", "其他共用此帳號的服務也會改用新密碼。", "A nova senha também valerá para os outros serviços que usam esta conta.", "このアカウントを共有する他のサービスにも新しいパスワードが適用されます。"],
  passwordRule: [
    `Usa al menos ${minPasswordLength} caracteres.`,
    `Use at least ${minPasswordLength} characters.`,
    `密碼請至少輸入 ${minPasswordLength} 個字元。`,
    `Use pelo menos ${minPasswordLength} caracteres.`,
    `パスワードは${minPasswordLength}文字以上にしてください。`,
  ],
  passwordTooLong: ["La contraseña no puede superar 72 bytes.", "Use a password of at most 72 bytes.", "密碼最多 72 位元組。", "A senha pode ter no máximo 72 bytes.", "パスワードは72バイト以下にしてください。"],
  passwordMismatch: ["Las contraseñas no coinciden.", "The passwords do not match.", "兩次輸入的密碼不同。", "As senhas não coincidem.", "パスワードが一致しません。"],
  passwordExpired: ["Verifica tu correo de nuevo.", "Verify your email again.", "請重新驗證信箱。", "Verifique seu e-mail novamente.", "メールアドレスをもう一度確認してください。"],
  passwordSaved: ["Contraseña guardada.", "Password saved.", "密碼已儲存。", "Senha salva.", "パスワードを保存しました。"],
  passwordSaveError: ["No se pudo guardar la contraseña.", "Could not save the password.", "無法儲存密碼。", "Falha ao salvar a senha.", "パスワードを保存できませんでした。"],
  passwordLoginError: ["Revisa tu correo y contraseña.", "Check your email and password.", "請檢查電子郵件和密碼。", "Confira o e-mail e a senha.", "メールアドレスとパスワードを確認してください。"],
  passwordReset: ["Contraseña actualizada. Inicia sesión con tu nueva contraseña.", "Password updated. Sign in with your new password.", "密碼已更新，請使用新密碼登入。", "Senha atualizada. Entre com a nova senha.", "パスワードを更新しました。新しいパスワードでログインしてください。"],
  playerId: ["ID de jugador", "Player ID", "玩家 ID", "ID de jogador", "プレイヤーID"],
  playerIdentity: ["ID de jugador · {handle}", "Player ID · {handle}", "玩家 ID · {handle}", "ID de jogador · {handle}", "プレイヤーID · {handle}"],
  choosePlayerId: ["Elegir ID de jugador", "Choose player ID", "設定玩家 ID", "Escolher ID de jogador", "プレイヤーIDを設定"],
  playerIdRule: ["Elige de 3 a 20 letras de la a a la z, números o guiones bajos. El ID es fijo.", "Use 3–20 letters a–z, digits or underscores. Your ID is permanent.", "可用 3–20 個英文字母、數字或底線，儲存後固定。", "Use de 3 a 20 letras a–z, dígitos ou sublinhados. O ID é permanente.", "英小文字、数字、アンダースコアを3〜20文字で入力してください。IDは固定です。"],
  playerIdTaken: ["Ese ID ya está en uso.", "That player ID is already taken.", "這個玩家 ID 已有人使用。", "Esse ID já está em uso.", "このプレイヤーIDは使用されています。"],
  savePlayerId: ["Guardar ID de jugador", "Save player ID", "儲存玩家 ID", "Salvar ID de jogador", "プレイヤーIDを保存"],
  playerIdSaved: ["ID de jugador guardado.", "Player ID saved.", "玩家 ID 已儲存。", "ID de jogador salvo.", "プレイヤーIDを保存しました。"],
  playerIdError: ["No se pudo guardar el ID de jugador.", "Could not save the player ID.", "無法儲存玩家 ID。", "Falha ao salvar o ID de jogador.", "プレイヤーIDを保存できませんでした。"],
  reloadPlayerId: ["Volver a cargar el ID de jugador", "Reload player ID", "重新讀取玩家 ID", "Recarregar ID de jogador", "プレイヤーIDを再読み込み"],
  changeEmail: ["Cambiar correo", "Change email", "重新輸入信箱", "Alterar e-mail", "メールアドレスを変更"],
  signOut: ["Cerrar sesión", "Sign out", "登出", "Sair", "ログアウト"],
  sender: ["El correo llegará de {sender}.", "The verification email comes from {sender}.", "驗證信的寄件者會顯示為 {sender}。", "O e-mail chegará de {sender}.", "確認メールの差出人は {sender} です。"],
  emailSubject: ["Busca el mensaje con el asunto «{subject}».", "Look for the email titled “{subject}”.", "請找主旨為「{subject}」的信件。", "Procure o e-mail com o assunto “{subject}”.", "件名「{subject}」のメールを確認してください。"],
  sent: ["Código enviado a {email}.", "Code sent to {email}.", "驗證碼已寄到 {email}。", "Código enviado para {email}.", "{email} に確認コードを送信しました。"],
  refresh: ["Actualizar", "Refresh", "重新整理", "Atualizar", "更新"],
  noBackup: ["Aún no hay un respaldo en la nube.", "No cloud backup yet.", "目前沒有雲端備份。", "Ainda não há backup na nuvem.", "クラウドにバックアップはまだありません。"],
  latest: ["Respaldo en la nube · {date}", "Cloud backup · {date}", "雲端備份時間 · {date}", "Backup na nuvem · {date}", "クラウドバックアップ · {date}"],
  automatic: ["Sincronización automática activa.", "Automatic sync is on.", "已開啟自動同步。", "Sincronização automática ativa.", "自動同期が有効です。"],
  syncBusy: ["Sincronizando…", "Syncing…", "同步中…", "Sincronizando…", "同期中…"],
  synced: ["Partida sincronizada.", "Progress synced.", "進度已同步。", "Progresso sincronizado.", "進捗を同期しました。"],
  syncPending: ["Se restaurará al volver al menú.", "The cloud save will load when you return to the menu.", "回到首頁或角色選擇後會載入雲端進度。", "O save da nuvem será carregado ao voltar ao menu.", "メニューに戻るとクラウドセーブを読み込みます。"],
  syncTab: ["Cierra las otras pestañas del juego para restaurar.", "Close other game tabs to load cloud progress.", "關閉其他遊戲分頁後，會載入雲端進度。", "Feche as outras abas do jogo para carregar o progresso na nuvem.", "他のゲームタブを閉じるとクラウドの進捗を読み込みます。"],
  syncConflict: ["La partida local y la de la nube son distintas. Elige cuál conservar.", "Local and cloud progress differ. Choose which save to keep.", "本機和雲端進度不同，請選擇要保留的存檔。", "O save local e o da nuvem são diferentes. Escolha qual manter.", "端末とクラウドの進捗が異なります。残すセーブを選んでください。"],
  importPending: ["Importado localmente. Confirma en la nube.", "Imported locally. Confirm in Cloud save.", "已匯入本機，請到雲端存檔確認。", "Importado neste dispositivo. Confirme na nuvem.", "端末に読み込みました。クラウドセーブで確認してください。"],
  importHelp: ["Elige «Subir progreso» para revisar y subir la partida importada.", "Choose “Back up this device” to review and upload the imported save.", "要上傳匯入的存檔，請選「備份這台裝置」並確認內容。", "Escolha “Fazer backup deste dispositivo” para revisar e enviar o save importado.", "読み込んだセーブを送るには「この端末をバックアップ」で内容を確認してください。"],
  replaceWarning: ["Se guardará la versión anterior en el historial y se reemplazará toda la partida en la nube.", "The current cloud save will be kept in history. This device’s save will replace it in full.", "確認後會先將原本的雲端存檔保留在「雲端歷史備份」，再用這台裝置的整份存檔取代。", "O save atual ficará no histórico da nuvem e será substituído por todo o save deste dispositivo.", "現在のクラウドセーブを履歴に保存し、この端末のセーブで全体を上書きします。"],
  syncOffline: ["Sin conexión. La partida se sincronizará al reconectar.", "Offline. Progress will sync when you reconnect.", "目前離線，重新連線後會再同步。", "Offline. O progresso será sincronizado ao reconectar.", "オフラインです。再接続時に同期します。"],
  upload: ["Subir progreso", "Back up this device", "備份這台裝置", "Fazer backup deste dispositivo", "この端末をバックアップ"],
  restore: ["Restaurar respaldo", "Restore backup", "還原雲端備份", "Restaurar backup", "バックアップを復元"],
  replaceCloud: ["Reemplazar respaldo", "Replace cloud backup", "覆蓋雲端備份", "Substituir backup", "クラウドのバックアップを上書き"],
  restoreConfirm: ["Respaldar y restaurar", "Back up and restore", "備份並還原", "Fazer backup e restaurar", "バックアップして復元"],
  localPreview: ["Partida de este navegador", "Save on this device", "這台裝置的存檔", "Save deste dispositivo", "この端末のセーブ"],
  restoreWarning: ["Se guardará una copia en el historial antes de reemplazar la partida de este navegador.", "Your current save will be backed up in history before it is replaced.", "確認後會先將目前進度存入「存檔紀錄」，再套用雲端備份。", "O save atual será salvo no histórico antes de ser substituído.", "現在のセーブを履歴に保存してから置き換えます。"],
  download: ["Descargar copia anterior", "Download previous save", "下載還原前的存檔", "Baixar save anterior", "復元前のセーブをダウンロード"],
  busy: ["Conectando…", "Working…", "處理中…", "Processando…", "処理中…"],
  completeUpload: ["Respaldo en la nube guardado.", "Cloud backup saved.", "已儲存雲端備份。", "Backup salvo na nuvem.", "クラウドにバックアップしました。"],
  completeRestore: ["Partida restaurada en este navegador.", "Save restored in this browser.", "已在這個瀏覽器還原存檔。", "Save restaurado neste navegador.", "このブラウザーにセーブを復元しました。"],
  connection: ["No se pudo acceder a la nube. Inténtalo de nuevo.", "Could not access cloud saves. Try again.", "無法連線至雲端存檔。請再試一次。", "Falha ao acessar a nuvem. Tente novamente.", "クラウドに接続できませんでした。もう一度お試しください。"],
  emailError: ["No se pudo enviar el código. Revisa el correo o inténtalo más tarde.", "Could not send the code. Check the address or try again later.", "無法寄送驗證碼。請確認信箱或稍後再試。", "Falha ao enviar o código. Confira o e-mail ou tente mais tarde.", "コードを送信できませんでした。アドレスを確認するか、しばらくしてからお試しください。"],
  rateLimit: ["Demasiadas solicitudes. Inténtalo más tarde.", "Too many requests. Try again later.", "操作過於頻繁，請稍後再試。", "Muitas solicitações. Tente mais tarde.", "操作が多すぎます。しばらくしてからお試しください。"],
  challengeFailed: ["No se completó la verificación. Inténtalo de nuevo.", "Verification failed. Please try again.", "未完成人機驗證，請再試一次。", "A verificação falhou. Tente novamente.", "認証できませんでした。もう一度お試しください。"],
  assetsRejected: ["Progreso no válido. Se conservaron ambas partidas.", "Progress failed validation. Both saves were kept.", "進度未通過檢查，本機和雲端存檔均已保留。", "Progresso inválido. Ambos os saves foram mantidos.", "進行状況を確認できません。両方のセーブを保持しました。"],
  continueLocal: ["Ver personajes locales", "View local characters", "查看本機角色", "Ver personagens locais", "端末のキャラクターを見る"],
  notUploaded: ["La partida local no se subió. Exporta una copia antes de cambiar de dispositivo.", "Local progress was not uploaded. Export a copy before switching devices.", "本機進度尚未上傳。換裝置前，請先在選角畫面匯出存檔。", "O progresso local não foi enviado. Exporte uma cópia antes de trocar de dispositivo.", "端末の進行状況は未送信です。端末を変える前にセーブを書き出してください。"],
  rejectedCharacter: ["Datos de personaje", "Character data", "角色資料", "Dados do personagem", "キャラクター情報"],
  rejectedRun: ["Recompensas de partida", "Run rewards", "未結算的關卡獎勵", "Recompensas da partida", "ステージ報酬"],
  rejectedGear: ["Datos de equipo", "Equipment data", "裝備資料", "Dados do equipamento", "装備情報"],
  rejectedStash: ["Inventario", "Inventory", "背包或物品數量", "Inventário", "所持品"],
  rejectedGain: ["Cambio de progreso", "Progress change", "兩次存檔間的進度變化", "Alteração de progresso", "進行状況の変化"],
  rejectedValue: ["Valor fuera de rango", "Invalid value", "進度數值或格式異常", "Valor inválido", "数値または形式の不一致"],
  invalidCode: ["El código no es válido o ha caducado. Revísalo o pide otro.", "The code is invalid or expired. Check it or request another.", "驗證碼錯誤或已過期。請確認或重新索取。", "Código inválido ou expirado. Confira ou solicite outro.", "コードが無効か期限切れです。確認するか、再送信してください。"],
  uploadConflict: ["El respaldo cambió en otro dispositivo. Revisa la fecha antes de volver a subir.", "Another device updated the backup. Review the new date before backing up again.", "另一台裝置已更新備份。請確認最新時間，再重新上傳。", "Outro dispositivo atualizou o backup. Confira a data antes de enviar de novo.", "別の端末でバックアップが更新されました。日時を確認してからやり直してください。"],
  invalidSave: ["La partida no es compatible con esta versión.", "This save is incompatible with this version.", "這份存檔與目前版本不相容。", "O save é incompatível com esta versão.", "現在のバージョンではこのセーブを使用できません。"],
  emptyLocal: ["No hay progreso en este navegador para subir.", "There is no progress in this browser to back up.", "這個瀏覽器目前沒有可備份的進度。", "Não há progresso neste navegador para salvar.", "このブラウザーにはバックアップできる進捗がありません。"],
  localChanged: ["La partida local cambió. Revisa de nuevo el respaldo.", "The local save changed. Preview the backup again.", "本機進度已變更，請重新預覽備份。", "O save local mudou. Revise o backup novamente.", "ローカルセーブが変更されました。もう一度バックアップを確認してください。"],
  localWrite: ["No se pudo restaurar la partida en este navegador.", "Could not restore the save in this browser.", "無法在這個瀏覽器還原存檔。", "Falha ao restaurar o save neste navegador.", "このブラウザーにセーブを復元できませんでした。"],
};

const table = "ro_cloud_saves";
const profiles = "ro_player_profiles";
const passwordProofMs = 10 * 60 * 1000;

// The local HUD needs no email, internal account UUID or network subscription.
let localProfile = {signedIn: false, playerId: null};
const profileListeners = new Set();

export function watchLocalProfile(listener) {
  profileListeners.add(listener);
  listener(localProfile);
  return () => profileListeners.delete(listener);
}

const metadata = "revision,updated_at";
const configUrl = new URL("./cloud-save-config.json", import.meta.url);

async function loadConfig() {
  try {
    const response = await fetch(configUrl, {signal: AbortSignal.timeout(8000)});
    if (!response.ok) return null;
    const settings = await response.json();
    const {supabaseUrl, publishableKey, emailSender, emailRedirectTo, emailSubject, allowedOrigins, friendsEnabled} = settings;
    const sharedPassword = settings.sharedPassword ?? Boolean(settings.sharedAccountService);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
    if (allowedOrigins !== undefined && !local &&
        (!Array.isArray(allowedOrigins) || !allowedOrigins.includes(location.origin))) return null;
    const url = new URL(supabaseUrl);
    if (url.username || url.password || url.search || url.hash) return null;
    if (url.protocol !== "https:" && !(url.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) return null;
    if (typeof publishableKey !== "string") return null;
    const key = publishableKey.startsWith("sb_publishable_")
      || /^[\w-]+\.[\w-]+\.[\w-]+$/.test(publishableKey)
      && JSON.parse(atob(publishableKey.split(".")[1].replaceAll("-", "+").replaceAll("_", "/"))).role === "anon";
    if (!key) return null;
    return {
      url: url.href.replace(/\/$/, ""), publishableKey, emailSender, sharedPassword, privatePreview: settings.privatePreview === true,
      // The offline launcher can serve a copy configured for a different site.
      // Its origin cannot authenticate against that site's game gateway.
      preferLogin: settings.privatePreview !== true && (!allowedOrigins || allowedOrigins.includes(location.origin)),
      emailRedirectTo, emailSubject, friendsEnabled: friendsEnabled === true,
      guildsEnabled: settings.guildsEnabled === true && settings.townFriendsEnabled === true &&
        friendsEnabled === true && settings.saveProtection === true,
      townFriendsEnabled: settings.townFriendsEnabled === true && settings.saveProtection === true,
      saveProtection: settings.saveProtection === true,
      confirmedImports: settings.saveProtection === true && settings.confirmedImports === true,
      liveHandoff: settings.liveHandoff === true,
      turnstileSiteKey: settings.turnstileSiteKey,
      signupEmailSubject: settings.signupEmailSubject || emailSubject,
      resetEmailRedirectTo: settings.resetEmailRedirectTo || emailRedirectTo,
      resetEmailSubject: settings.resetEmailSubject || emailSubject,
    };
  } catch {
    return null;
  }
}

function check({data, error}) {
  if (error) throw error;
  return data;
}

async function writeBackup(client, owner, revision, save) {
  const rows = client.from(table);
  if (!revision) {
    const result = await rows.insert({owner_id: owner, save}).select(metadata).single();
    return result.error?.code === "23505" ? null : check(result);
  }
  return check(await rows.update({save}).eq("owner_id", owner).eq("revision", revision)
    .select(metadata).maybeSingle());
}

export async function installCloudSave({translate, canManage, canRestore, readLocal, snapshot, hasLocal, validate, summarize, restore, setPlayBlocked, checkpointRun, friendGame}) {
  const dialog = document.getElementById("cloud-save");
  if (!dialog) return;
  const config = await loadConfig();
  if (!config) return;

  document.body.classList.add("cloud-save-enabled");
  const splash = document.getElementById("splash");
  splash.querySelector('[data-sp-tab="guest"]').click();
  const splashTabs = document.getElementById("sp-account-tabs");
  const tabs = [...splashTabs.querySelectorAll('[role="tab"]')];
  const [guestTab, loginTab, registerTab] = tabs;
  if (config.privatePreview) {
    registerTab.hidden = true;
    registerTab.style.display = "none";
    document.getElementById(registerTab.getAttribute("aria-controls")).hidden = true;
    tabs.splice(tabs.indexOf(registerTab), 1);
  }
  const splashPanels = Object.fromEntries([guestTab, loginTab, registerTab].map(tab => [tab.dataset.cloudTab,
    document.getElementById(tab.getAttribute("aria-controls"))]));
  const playButton = document.getElementById("sp-play");
  const townButton = document.getElementById("sp-town");
  const startButtons = [playButton, townButton];
  const splashAccount = document.getElementById("sp-cloud");
  const splashIdentity = document.getElementById("sp-cloud-identity");
  const profileName = document.getElementById("pb-name");
  const selectAccount = document.getElementById("save-cloud");
  const openers = [splashAccount, selectAccount];
  const syncLabels = [...document.querySelectorAll(".cloud-sync-status")];
  const storageKey = `ro-survivors.cloud-auth.v1:${config.url}:${new URL(".", document.baseURI).pathname}`;
  const rememberedEmailKey = `${storageKey}:remembered-email`;
  const cooldownKey = `${storageKey}:mail-cooldowns`;
  let cooldowns = {};
  let stopCountdown;
  const baseKey = `${storageKey}:progress`;
  const importKey = baseKey + ":import";
  const pendingImport = () => config.confirmedImports && localStorage.getItem(importKey);
  const syncInterval = 4000;
  const remoteInterval = 20000;
  let syncPromise, syncState, lastLocal;
  let lastSync = 0;
  let urgentTimer, urgentPending = false;
  let lastUpload = 0;
  let historyRows;
  let authGeneration = 0;
  const title = dialog.querySelector("h2");
  const close = document.getElementById("cloud-save-close");
  const content = document.getElementById("cloud-save-content");
  const formBody = content.parentElement;
  const actions = document.getElementById("cloud-save-actions");
  const footer = actions.parentElement;
  const status = document.getElementById("cloud-save-status");
  const download = document.getElementById("cloud-save-download");
  let client, user, remote, preview, pendingEmail, backupLink, notice;
  let address = "";
  let rememberAccount = false;
  let accountView = "password";
  let playerId;
  let passwordProof;
  let recovery, verification;
  let retryUploadAt = 0;
  let busy = false;
  let accountGeneration = 0;
  let splashTab = "guest";
  // One form is shared by the two account tabs and the in-game dialog.
  // Keep inactive title flows only in this page, never in the game save.
  const tabDrafts = new Map();
  let activeFlow = {};
  let pendingEntry;
  let guildReturn;
  const gameReady = new MutationObserver(enterCharacters);
  const play = config.saveProtection ? createCloudPlay({
    getClient: () => client, storageKey, label, setPlayBlocked, confirmedImports: config.confirmedImports,
    onLeaseChange: () => { friends?.refreshTown(); guilds?.leaseChanged(); },
    onGuild: config.guildsEnabled ? kind => guilds?.receive(kind) : null,
    onFriend: config.townFriendsEnabled && config.friendsEnabled ? event => friends?.receiveTown(event) : null,
    flush: config.liveHandoff ? flushForHandoff : null,
    retry: () => run(() => synchronize(true)),
    exit: () => run(signOut),
  }) : null;
  const friends = config.friendsEnabled ? installGameFriends({
    translate,
    game: config.townFriendsEnabled ? friendGame : null,
    getLease: () => play?.friendLease(),
    getClient: () => client,
    getOwner: () => user?.id,
    getPlayerId: config.townFriendsEnabled ? () => play.valid() && playerId : null,
    canOpenAccount: canManage,
    accountLabel: label,
    savePlayerId,
    openAccount: () => openers.find(button => button.getClientRects().length)?.click(),
  }) : null;

  const guilds = config.guildsEnabled ? installGuilds({
    getClient: () => client,
    getOwner: () => user?.id,
    ready: () => play.valid() && !play.transferring(),
    openAccount: openGuildAccount,
    game: friendGame,
  }) : null;

  function label(key, values = {}) {
    return translate(...copy[key]).replace(/\{(\w+)\}/g, (_, name) => values[name]);
  }

  function paragraph(key, values, parent = content) {
    const p = document.createElement("p");
    p.textContent = label(key, values);
    parent.append(p);
  }

  function action(key, onClick, {primary = false, parent = actions, form, disabled = false} = {}) {
    const button = document.createElement("button");
    button.type = form ? "submit" : "button";
    if (form) button.setAttribute("form", form.id);
    button.className = primary ? "ro-btn primary" : "ro-btn";
    button.textContent = label(key);
    button.disabled = busy || disabled;
    if (onClick) button.onclick = onClick;
    parent.append(button);
    return button;
  }

  function renderProfileName() {
    const name = user ? playerId || label("signedIn") : label("guestTab");
    if (profileName.textContent !== name) profileName.textContent = name;
    const id = user ? playerId ?? null : null;
    if (localProfile.signedIn === Boolean(user) && localProfile.playerId === id) return;
    localProfile = {signedIn: Boolean(user), playerId: id};
    for (const listener of profileListeners) listener(localProfile);
  }

  function render() {
    stopCountdown?.();
    renderProfileName();
    const resetting = accountView === "resetPassword" || (!user && accountView === "setPassword");
    const signInTitle = accountView === "register" ? "register" : "signIn";
    title.textContent = label(resetting ? "forgotPassword" : user ? "title" : signInTitle);
    close.textContent = label("close");
    splashTabs.setAttribute("aria-label", label("accountTabs"));
    guestTab.textContent = label("guestTab");
    loginTab.textContent = label("signIn");
    registerTab.textContent = label("registerTab");
    splashAccount.textContent = label("title");
    splashAccount.hidden = !user;
    splashIdentity.textContent = user ? label("signedInAs", {email: user.email}) : "";
    splashIdentity.hidden = !user;
    selectAccount.textContent = label(user ? "title" : "loginEntry");
    splashAccount.disabled = selectAccount.disabled = busy;
    const syncText = user && syncState ? label(syncState.key) : "";
    for (const indicator of syncLabels) {
      indicator.hidden = !syncText;
      if (indicator.textContent !== syncText) indicator.textContent = syncText;
      indicator.toggleAttribute("data-error", Boolean(syncState?.error));
    }
    const panel = accountPanel();
    if (!panel) return;
    const focus = panel.contains(document.activeElement) && ![title, close].includes(document.activeElement);
    content.replaceChildren();
    actions.replaceChildren();
    actions.classList.remove("cloud-signed-in-actions");
    download.replaceChildren();
    const message = notice ?? syncState;
    status.textContent = busy ? label("busy") : message ? label(message.key) : "";
    if (!busy && message?.detail) status.textContent += "（" + label(message.detail) + "）";
    status.toggleAttribute("data-error", !busy && Boolean(message?.error));

    status.classList.toggle("cloud-registered", !busy && message?.key === "alreadyRegistered");
    if (!client) {
      action("refresh", () => run(connect));
    } else if (accountView === "setPassword" && (user || recovery)) {
      renderPasswordSettings();
    } else if (accountView === "playerId" && user) {
      renderPlayerIdSettings();
    } else if (!user || accountView === "verifyPassword") {
      renderLogin();
    } else if (splashTab !== "guest") {
      paragraph("signedInAs", {email: user.email});
      if (syncState?.key === "assetsRejected") {
        paragraph("notUploaded");
        action("continueLocal", () => {
          if (syncState?.key !== "assetsRejected" || syncPromise ||
              (play && (!play.valid() || play.blocked() || play.transferring()))) return;
          // Same local Play path as the guest tab. Preserve the account, error
          // and cloud revision. Do not turn a rejected upload into a sync.
          selectSplashTab("guest");
          if (playButton.classList.contains("ready") && !playButton.disabled) playButton.click();
        });
      } else {
        actions.classList.add("cloud-signed-in-actions");
        const disabled = !canStartGame() || !playButton.classList.contains("ready");
        action("playGame", () => startFromAccount(playButton), {primary: true, disabled: disabled || playButton.disabled});
        action("enterTown", () => startFromAccount(townButton), {disabled: disabled || townButton.disabled});
      }
      action("title", openAccount);
      action("signOut", () => run(signOut));
    } else if (preview) {
      renderPreview();
    } else if (historyRows) {
      renderHistory();
    } else {
      renderAccount();
    }
    if (activeFlow.fields && !user && !dialog.open) {
      for (const input of content.querySelectorAll("input")) {
        if (activeFlow.fields.has(input.name)) input.value = activeFlow.fields.get(input.name);
      }
      if (!busy) delete activeFlow.fields;
    }
    if (backupLink) {
      backupLink.textContent = label("download");
      download.append(backupLink);
    }
    if (focus || dialog.open && !dialog.contains(document.activeElement)) {
      const fallback = dialog.open ? title : tabs.find(tab => tab.dataset.cloudTab === splashTab);
      (content.querySelector("input:enabled") ?? fallback).focus({preventScroll: true});
    }
  }

  function accountPanel() {
    if (dialog.open) return dialog;
    if (splashTab !== "guest") return splashPanels[splashTab];
  }

  function resetAddress() {
    address = "";
    if (accountView === "password") {
      try { address = localStorage.getItem(rememberedEmailKey) ?? ""; }
      catch { /* The login form also works without persistent storage. */ }
    }
    rememberAccount = Boolean(address);
  }

  function rememberEmail(email) {
    try {
      if (email) localStorage.setItem(rememberedEmailKey, email);
      else localStorage.removeItem(rememberedEmailKey);
    } catch {
      // A storage restriction must not interrupt an authenticated session.
      rememberAccount = false;
    }
  }

  function clearTabDrafts() {
    for (const draft of tabDrafts.values()) disposeRecovery(draft.recovery);
    tabDrafts.clear();
  }

  function switchTab(value) {
    if (value === splashTab || dialog.open) return;
    if (!user && splashTab !== "guest") {
      const fields = new Map();
      for (const input of content.querySelectorAll('input[type="password"], input[name="code"]')) {
        fields.set(input.name, input.value);
      }
      const email = content.querySelector('input[type="email"]:not([hidden])');
      tabDrafts.set(splashTab, {flow: activeFlow, accountView, pendingEmail,
        address: email?.value ?? address, rememberAccount, notice, recovery, fields});
      // Transfer ownership of the isolated recovery client to the paused tab.
      recovery = undefined;
    }
    selectSplashTab(value);
  }

  function resetAccountView() {
    activeFlow = {};
    guildReturn = undefined;
    stopCountdown?.();
    accountGeneration++;
    verification?.abort();
    historyRows = undefined;
    clearRecovery();
    preview = pendingEmail = backupLink = notice = undefined;
    accountView = user ? "account" : splashTab === "register" ? "register" : "password";
    resetAddress();
    content.replaceChildren();
    actions.replaceChildren();
    download.replaceChildren();
  }

  function selectSplashTab(value, connectNow = true) {
    if (config.privatePreview && value === "register") return;
    if (value === splashTab) return;
    pendingEntry = undefined;
    gameReady.disconnect();
    splashTab = value;
    resetAccountView();
    const draft = tabDrafts.get(value);
    if (draft && !user) {
      tabDrafts.delete(value);
      ({accountView, pendingEmail, address, rememberAccount, notice, recovery} = draft);
      activeFlow = draft.flow;
      activeFlow.fields = draft.fields;
      if (recovery?.expiresAt && Date.now() >= recovery.expiresAt) {
        clearRecovery();
        activeFlow = {};
        accountView = "resetPassword";
        result("passwordExpired", true);
      }
    }
    for (const tab of tabs) {
      const key = tab.dataset.cloudTab;
      const selected = key === value;
      tab.classList.toggle("active", selected);
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      splashPanels[key].hidden = !selected;
    }
    // The title tabs and the in-game dialog use the same account form.
    if (value === "guest") {
      dialog.insertBefore(formBody, footer);
      footer.append(actions);
    } else {
      splashPanels[value].append(formBody, actions);
    }
    render();
    if (connectNow && value !== "guest" && !client) void run(connect);
  }

  function finishSplashSignIn(generation) {
    if (!user || splashTab === "guest" || accountGeneration !== generation || dialog.open) return;
    pendingEntry = user.id;
    enterCharacters();
  }

  function canStartGame() {
    return user && !busy && !dialog.open && splashTab !== "guest" &&
      !splash.matches(".hidden, .menu, .leaving") &&
      (!play || (play.valid() && !play.blocked() && !play.transferring())) &&
      (!syncState || syncState.key === "synced");
  }

  // Use the existing title actions so character selection keeps the intended destination.
  function startFromAccount(button) {
    if (!canStartGame() || button.disabled || !playButton.classList.contains("ready")) return;
    selectSplashTab("guest");
    button.click();
  }

  function enterCharacters() {
    if (!pendingEntry || pendingEntry !== user?.id || syncPromise || !canStartGame()) return;
    if (!playButton.classList.contains("ready") || playButton.disabled) {
      gameReady.observe(playButton, {attributes: true, attributeFilter: ["class", "disabled"]});
      return;
    }
    startFromAccount(playButton);
  }

  function showAccountView(view) {
    if (config.privatePreview && ["register", "resetPassword", "verifyPassword", "setPassword"].includes(view)) return;
    clearRecovery();
    const switchingRegistration = (accountView === "register") !== (view === "register");
    accountView = view;
    if (switchingRegistration) resetAddress();
    pendingEmail = undefined;
    notice = undefined;
    render();
  }

  function formFor(id, submit) {
    const form = document.createElement("form");
    form.id = id;
    form.onsubmit = event => {
      event.preventDefault();
      if (!busy) submit(new FormData(form));
    };
    content.append(form);
    return form;
  }

  function field(form, key, attributes = {}) {
    const labelElement = document.createElement("label");
    const input = document.createElement("input");
    labelElement.textContent = label(key);
    input.name = key;
    input.required = true;
    input.disabled = busy;
    input.spellcheck = false;
    for (const [name, value] of Object.entries(attributes)) input.setAttribute(name, value);
    labelElement.append(input);
    form.append(labelElement);
    return input;
  }

  function emailField(form) {
    const input = field(form, "email", {type: "email", autocomplete: "username"});
    input.value = address;
    input.oninput = () => {
      address = input.value;
      if (notice?.key === "alreadyRegistered") {
        notice = undefined;
        status.textContent = "";
        status.classList.remove("cloud-registered");
        status.removeAttribute("data-error");
      }
    };
  }

  function loginOptions(form) {
    const options = document.createElement("div");
    options.className = "cloud-login-options";
    const remember = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "rememberAccount";
    checkbox.disabled = busy;
    checkbox.checked = rememberAccount;
    checkbox.onchange = () => {
      rememberAccount = checkbox.checked;
      if (!rememberAccount) rememberEmail("");
    };
    remember.append(checkbox, label("rememberAccount"));

    const forgot = document.createElement("button");
    forgot.type = "button";
    forgot.disabled = busy;
    forgot.textContent = label("forgotPassword");
    forgot.onclick = () => showAccountView("resetPassword");
    options.append(remember);
    if (!config.privatePreview) options.append(forgot);
    form.append(options);
  }

  // Persist only a digest and an absolute expiry. Both password workflows use
  // the same OTP endpoint. Signup and its resends have their own cooldown.
  function mailKey(email, registering) {
    return progressDigest([registering ? "signup" : "otp", email.trim().toLowerCase()]);
  }

  let persistentCooldowns = true;
  function readCooldowns() {
    try {
      if (persistentCooldowns) cooldowns = JSON.parse(localStorage.getItem(cooldownKey) || "{}");
    } catch { persistentCooldowns = false; }
    if (!cooldowns || typeof cooldowns !== "object" || Array.isArray(cooldowns)) cooldowns = {};
    for (const [key, until] of Object.entries(cooldowns)) {
      if (!Number.isFinite(until) || until <= Date.now() || until > Date.now() + 60000) delete cooldowns[key];
    }
    return cooldowns;
  }

  function setCooldown(key, seconds) {
    readCooldowns();
    if (seconds > 0) cooldowns[key] = Date.now() + seconds * 1000;
    else delete cooldowns[key];
    try {
      if (Object.keys(cooldowns).length) localStorage.setItem(cooldownKey, JSON.stringify(cooldowns));
      else localStorage.removeItem(cooldownKey);
    } catch { persistentCooldowns = false; }
  }

  function mailAction(key, form) {
    const button = action(key, form ? null : () => run(sendCode, "emailError"), {primary: !!form, form});
    button.classList.add("cloud-mail-action");
    if (!form) button.classList.add("cloud-resend");
    if (busy) return;
    const registering = accountView === "register";
    const input = form?.elements.namedItem("email");
    const email = () => (pendingEmail ?? input?.value ?? user?.email ?? "").trim();
    const resume = form && action("enterCode", () => run(() => sendCode(true), "emailError"), {primary: true});
    if (resume) resume.hidden = true;
    let timer, generation = 0;
    function tick(until) {
      // Updating just the button keeps the OTP input, caret and focus intact.
      const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      button.disabled = seconds > 0;
      button.classList.toggle("primary", !!form && !seconds);
      button.textContent = seconds ? label("resendWait", {seconds}) : label(key);
      if (resume) resume.hidden = !seconds;
      if (seconds) timer = setTimeout(() => tick(until), Math.max(1, until - Date.now() - (seconds - 1) * 1000));
    }
    async function refresh() {
      const current = ++generation;
      clearTimeout(timer);
      const value = email();
      const id = value && Object.keys(readCooldowns()).length ? await mailKey(value, registering) : null;
      if (current === generation) tick(id ? cooldowns[id] ?? 0 : 0);
    }
    function onStorage(event) {
      if (event.key === cooldownKey || !event.key) void refresh();
    }
    input?.addEventListener("input", refresh);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", refresh);
    stopCountdown = () => {
      ++generation;
      clearTimeout(timer);
      input?.removeEventListener("input", refresh);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", refresh);
      stopCountdown = undefined;
    };
    void refresh();
  }

  function renderLogin() {
    if (accountView === "password") {
      if (config.privatePreview) paragraph("privatePreview");
      const form = formFor("cloud-save-login", data => run(() =>
        loginWithPassword(data.get("email").trim(), data.get("password"), data.has("rememberAccount")), "passwordLoginError"));
      emailField(form);
      field(form, "password", {type: "password", autocomplete: "current-password"});
      loginOptions(form);
      if (dialog.open && !config.privatePreview) action("register", () => showAccountView("register"));
      action("signIn", null, {primary: true, form});
      return;
    }

    const verifying = Boolean(pendingEmail);
    const registering = accountView === "register";
    if (registering && !verifying) {
      renderRegistration();
      return;
    }
    const verifyPassword = accountView === "verifyPassword";
    const resetPassword = accountView === "resetPassword";
    if (verifying) paragraph(registering ? "registerSent" : "sent", {email: pendingEmail});
    else if (verifyPassword || resetPassword && address) paragraph("checkEmail", {email: verifyPassword ? user.email : address});
    if (typeof config.emailSender === "string" && config.emailSender) paragraph("sender", {sender: config.emailSender});
    if (verifying) {
      let subject = config.emailSubject;
      if (registering) subject = config.signupEmailSubject;
      else if (resetPassword) subject = config.resetEmailSubject;
      if (subject) paragraph("emailSubject", {subject});
    }

    const form = formFor("cloud-save-login", data => verifying
      ? run(() => verify(data.get("code")), "invalidCode")
      : run(sendCode, "emailError"));
    if (verifying) {
      field(form, "code", {inputmode: "numeric", autocomplete: "one-time-code", pattern: "[0-9]{6,10}", maxlength: "10"});
    } else if (!verifyPassword) {
      emailField(form);
    }

    if (verifyPassword) action("cancel", () => showAccountView("account"));
    else if (!registering || dialog.open) action("backToLogin", () => showAccountView("password"));
    if (verifying) {
      if (!verifyPassword) action("changeEmail", () => showAccountView(accountView));
      mailAction("resend");
      action(registering ? "registerCode" : "verify", null, {primary: true, form});
    } else {
      mailAction("send", form);
    }
  }

  function newPassword(data) {
    const password = data.get("password");
    if (password !== data.get("confirmPassword")) result("passwordMismatch", true);
    else if (Array.from(password).length < minPasswordLength) result("passwordRule", true);
    else if (new TextEncoder().encode(password).length > 72) result("passwordTooLong", true);
    else return password;
    status.textContent = label(notice.key);
    status.setAttribute("data-error", "");
  }

  function newPasswordFields(form) {
    field(form, "password", {type: "password", autocomplete: "new-password"});
    field(form, "confirmPassword", {type: "password", autocomplete: "new-password"});
  }

  function renderRegistration() {
    paragraph("passwordRule");
    const form = formFor("cloud-save-registration", data => {
      const password = newPassword(data);
      if (password) void run(() => sendCode(false, password), "registerError");
    });
    emailField(form);
    newPasswordFields(form);
    if (dialog.open) action("backToLogin", () => showAccountView("password"));
    mailAction("register", form);
  }

  function hasPasswordProof() {
    return Boolean(user && passwordProof?.owner === user.id && Date.now() < passwordProof.expiresAt);
  }

  function renderPasswordSettings() {
    if (config.sharedPassword) paragraph("sharedPassword");
    paragraph("passwordRule");
    const form = formFor("cloud-save-password", data => {
      const password = newPassword(data);
      if (password) void run(() => savePassword(password), "passwordSaveError");
    });
    const username = document.createElement("input");
    username.type = "email";
    username.autocomplete = "username";
    username.name = "email";
    username.value = recovery?.email ?? user.email;
    username.hidden = true;
    form.append(username);
    newPasswordFields(form);
    action("cancel", () => showAccountView(user ? "account" : "password"));
    action("savePassword", null, {primary: true, form});
  }

  function renderPlayerIdSettings() {
    title.textContent = label("choosePlayerId");
    paragraph("playerIdRule");
    const form = formFor("cloud-save-player-id", data => run(() => choosePlayerId(data.get("playerId")), "playerIdError"));
    field(form, "playerId", {pattern: "[A-Za-z0-9_]{3,20}", maxlength: "20", autocomplete: "off", autocapitalize: "none"});
    action("cancel", () => guildReturn ? returnToGuild() : showAccountView("account"));
    action("savePlayerId", null, {primary: true, form});
  }

  function cloudDate(row) {
    return new Date(row.updated_at).toLocaleString(document.documentElement.lang);
  }

  function renderAccount() {
    const identity = document.createElement("p");
    identity.textContent = user.email;
    content.append(identity);
    if (playerId) paragraph("playerIdentity", {handle: playerId});
    const accountActions = document.createElement("div");
    accountActions.className = "cloud-account-actions";
    if (!config.privatePreview) action("passwordSettings", () => showAccountView(hasPasswordProof() ? "setPassword" : "verifyPassword"), {parent: accountActions});
    if (playerId === null) action("choosePlayerId", () => showAccountView("playerId"), {parent: accountActions});
    if (playerId === undefined) action("reloadPlayerId", () => run(loadPlayerId, "playerIdError"), {parent: accountActions});
    if (friends) action("friends", () => { dialog.close(); friends.open(); }, {parent: accountActions});
    if (play && remote) action("cloudHistory", () => run(loadHistory), {parent: accountActions});
    content.append(accountActions);
    if (remote) paragraph("latest", {date: cloudDate(remote)});
    if (remote === null) paragraph("noBackup");
    paragraph(syncState?.key === "importPending" ? "importHelp" : "automatic");
    action("signOut", () => run(signOut));
    action("refresh", () => run(() => synchronize(true)));
    if (remote) action("restore", () => run(previewRestore));
    if (remote !== undefined) action("upload", () => run(previewUpload, "invalidSave"), {primary: true});
  }

  async function loadHistory() {
    const owner = user.id;
    const generation = accountGeneration;
    const rows = check(await client.from("ro_cloud_history").select(metadata)
      .eq("owner_id", owner).order("archived_at", {ascending: false}).limit(10));
    if (dialog.open && accountGeneration === generation && user?.id === owner) historyRows = rows;
  }

  function renderHistory() {
    title.textContent = label("cloudHistory");
    if (!historyRows.length) paragraph("noHistory");
    const list = document.createElement("ul");
    list.className = "cloud-history-list";
    for (const row of historyRows) {
      const item = document.createElement("li");
      const time = document.createElement("time");
      time.dateTime = row.updated_at;
      time.textContent = cloudDate(row);
      item.append(time);
      action("previewVersion", () => run(() => previewRestore(row.revision)), {parent: item});
      list.append(item);
    }
    content.append(list);
    action("cancel", () => { historyRows = undefined; render(); });
  }

  function renderPreview() {
    if (preview.mode === "history") {
      title.textContent = label("cloudHistory");
      paragraph("latest", {date: cloudDate(preview.row)});
      content.append(summarize(preview.save));
      paragraph("historyWarning");
      action("cancel", () => { preview = undefined; render(); });
      action("restoreVersion", () => run(confirmPreview, "localWrite"), {primary: true});
      return;
    }
    if (preview.mode === "restore" || remote) paragraph("latest", {date: cloudDate(preview.row)});
    if (preview.mode === "upload") paragraph("localPreview");
    content.append(summarize(preview.save));
    if (preview.mode === "restore") paragraph("restoreWarning");
    if (preview.mode === "upload" && preview.row && config.confirmedImports) paragraph("replaceWarning");
    action("cancel", () => { preview = undefined; render(); });
    action(preview.mode === "restore" ? "restoreConfirm" : remote ? "replaceCloud" : "upload",
      () => run(confirmPreview, preview.mode === "restore" ? "localWrite" : "connection"), {primary: true});
  }

  function result(key, error = false) {
    notice = {key, error};
  }

  function rejectedDetail(reason) {
    if (reason === "Unexpected asset gain") return "rejectedGain";
    if (["Invalid asset amount", "Invalid asset format", "Invalid save format"].includes(reason)) return "rejectedValue";
    if (reason === "Invalid run rewards") return "rejectedRun";
    if (["Invalid character", "Invalid character count"].includes(reason)) return "rejectedCharacter";
    if (["Gear identity changed", "Invalid or duplicated gear"].includes(reason)) return "rejectedGear";
    if (["Invalid inventory", "Invalid stash", "Invalid item", "Invalid jewel", "Unknown card",
      "Too many stash entries", "Invalid full save assets"].includes(reason)) return "rejectedStash";
  }

  function guardError(error) {
    if (error?.status === 429 || error?.code === "PT429") return "rateLimit";
    if (error?.code === "PT422") return "assetsRejected";
    if (error?.code === "weak_password") return "passwordRule";
    if (error?.code?.startsWith?.("captcha_")) return "challengeFailed";
  }

  async function captchaToken(action) {
    if (!config.turnstileSiteKey) return;
    const controller = verification = new AbortController();
    try {
      const {challenge} = await import("./cloud-challenge.js");
      return await challenge(config.turnstileSiteKey, action, status, controller.signal);
    } catch {
      controller.signal.throwIfAborted();
      throw Object.assign(new Error("Verification failed"), {code: "captcha_failed"});
    } finally {
      verification = undefined;
    }
  }

  async function run(work, fallback = "connection") {
    if (busy) return;
    const tab = splashTab;
    const flow = activeFlow;
    busy = true;
    notice = undefined;
    render();
    try {
      if (syncPromise) await syncPromise;
      await work();
    } catch (error) {
      if (error?.name !== "AbortError") {
        const key = guardError(error) ?? fallback;
        const draft = tabDrafts.get(tab);
        if (draft?.flow === flow) draft.notice = {key, error: true};
        else if (flow === activeFlow || user) result(key, true);
      }
    } finally {
      busy = false;
      finishGuildAccount();
      enterCharacters();
      render();
      if (urgentPending) queueImportant();
    }
  }

  function setUser(next) {
    const changed = user?.id !== next?.id;
    if (changed) {
      if (user) guildReturn = undefined;
      clearTabDrafts();
      activeFlow = {};
      pendingEntry = undefined;
      gameReady.disconnect();
      play?.reset(next?.id);
      clearTimeout(urgentTimer);
      urgentTimer = undefined;
      urgentPending = false;
      lastUpload = retryUploadAt = 0;
      historyRows = undefined;
      friends?.reset();
      guilds?.reset();
      clearRecovery();
      authGeneration++;
      lastSync = 0;
      lastLocal = undefined;
      syncState = undefined;
      remote = undefined;
      preview = undefined;
      pendingEmail = undefined;
      accountView = next ? "account" : splashTab === "register" ? "register" : "password";
      if (!next) resetAddress();
      playerId = undefined;
      passwordProof = undefined;
      notice = undefined;
      backupLink = undefined;
    }
    user = next;
    if (changed) friends?.refreshTown();
    document.body.classList.toggle("cloud-player", Boolean(user));
    renderProfileName();
  }

  async function createAccountClient(auth) {
    const {createClient} = await import("./vendor/supabase-client.js");
    return createClient(config.url, config.publishableKey, {
      auth: {detectSessionInUrl: false, flowType: "pkce", ...auth},
      global: {fetch: (url, init) => {
        const timeout = AbortSignal.timeout(String(url).includes("/auth/v1/") ? 16000 : 10000);
        const signal = init?.signal && AbortSignal.any ? AbortSignal.any([init.signal, timeout]) : timeout;
        return fetch(url, {...init, signal});
      }},
    });
  }

  async function connect() {
    const generation = accountGeneration;
    if (!client) {
      client = await createAccountClient({storageKey});
      client.auth.onAuthStateChange((_, session) => {
        const changed = user?.id !== session?.user?.id;
        setUser(session?.user);
        if (changed && !busy) {
          render();
          // Supabase Auth callbacks must return before starting another SDK request.
          setTimeout(() => {
            if (user) void onSignedIn();
          }, 0);
        }
      });
    }
    const {session} = check(await client.auth.getSession());
    setUser(session?.user);
    if (user) {
      await onSignedIn();
      finishSplashSignIn(generation);
    }
  }

  async function onSignedIn() {
    const profile = loadPlayerId().catch(() => {});
    await synchronize(true);
    if (dialog.open) await profile;
  }

  async function loginWithPassword(email, password, remember) {
    const generation = accountGeneration;
    const {session} = check(await client.auth.signInWithPassword({email, password}));
    if (!session?.user) throw new Error("Missing session");
    if (remember) rememberEmail(session.user.email ?? email);
    setUser(session.user);
    address = "";
    await onSignedIn();
    finishSplashSignIn(generation);
  }

  function showRegistered(email) {
    clearTabDrafts();
    if (dialog.open) showAccountView("password");
    else selectSplashTab("login");
    if (address.toLowerCase() !== email.toLowerCase()) rememberAccount = false;
    address = email;
    pendingEmail = undefined;
    result("alreadyRegistered", true);
  }

  async function sendCode(resumeOnly = false, password = null) {
    const registering = accountView === "register";
    const verifyPassword = accountView === "verifyPassword";
    const resetting = accountView === "resetPassword";
    if (!registering && !verifyPassword && !resetting) return;
    const email = (pendingEmail ?? (verifyPassword ? user.email : address)).trim();
    const generation = accountGeneration;
    const owner = user?.id;
    const flow = activeFlow;
    const tab = splashTab;
    const current = () => accountPanel() && activeFlow === flow && user?.id === owner;
    const key = await mailKey(email, registering);
    if (!current()) return;
    if (resetting && !recovery) {
      // Verifying recovery must not sign the player into the game.
      const {auth} = await createAccountClient({
        storageKey: storageKey + ":recovery", persistSession: false, autoRefreshToken: false,
      });
      if (!current()) return auth.dispose();
      recovery = {auth};
    }
    if (readCooldowns()[key]) {
      pendingEmail = email;
      return;
    }
    if (resumeOnly) return;

    const action = registering ? (password ? "signup" : "resend") : "otp";
    const captcha = await captchaToken(action);
    if (!current()) return;
    if (readCooldowns()[key]) {
      pendingEmail = email;
      return;
    }
    const options = {emailRedirectTo: resetting ? config.resetEmailRedirectTo : config.emailRedirectTo, captchaToken: captcha};
    let response;
    if (action === "signup") response = await client.auth.signUp({email, password, options});
    else if (action === "resend") response = await client.auth.resend({type: "signup", email, options});
    else {
      const auth = verifyPassword ? client.auth : recovery.auth;
      response = await auth.signInWithOtp({email, options: {...options, shouldCreateUser: false}});
    }
    const {data, error} = response;
    // With confirmation enabled GoTrue can return a sanitized user and HTTP
    // 200 for a duplicate signup. A blank resend response is inconclusive.
    const duplicate = error?.code === "user_already_exists" || error?.code === "email_exists" ||
      (!error && !data?.session && Array.isArray(data?.user?.identities) && data.user.identities.length === 0);
    if (registering && duplicate) {
      setCooldown(key, 0);
      if (current()) showRegistered(email);
      return;
    }
    if (error) {
      const seconds = error.status === 429 && /after (\d+) seconds?\b/i.exec(error.message)?.[1];
      if (!Number(seconds) || Number(seconds) > 60) throw error;
      setCooldown(key, Number(seconds));
    } else if (registering && data.session?.user) {
      setUser(data.session.user);
      address = "";
      await onSignedIn();
      finishSplashSignIn(generation);
      return;
    } else {
      setCooldown(key, 60);
    }
    // A send may finish while the other tab is visible. Only advance the
    // originating flow, never a new form opened after cancellation or login.
    if (current()) pendingEmail = email;
    else {
      const draft = tabDrafts.get(tab);
      if (draft?.flow === flow) {
        draft.pendingEmail = email;
        draft.fields.clear();
      }
    }
  }

  function disposeRecovery(pending) {
    if (!pending) return;
    const {auth} = pending;
    void auth.signOut({scope: "local"}).finally(() => auth.dispose());
  }

  function clearRecovery() {
    disposeRecovery(recovery);
    recovery = undefined;
  }

  async function verify(token) {
    const verifiedView = accountView;
    const generation = accountGeneration;
    const owner = user?.id;
    const credentials = {email: pendingEmail, token: token.trim()};
    if (verifiedView === "resetPassword") {
      const pending = recovery;
      const {session} = check(await pending.auth.verifyOtp({...credentials, type: "email"}));
      if (!session?.user) throw new Error("Missing password recovery session");
      pending.email = session.user.email;
      pending.expiresAt = Date.now() + passwordProofMs;
      const draft = tabDrafts.get("login");
      if (draft?.recovery === pending) {
        draft.pendingEmail = undefined;
        draft.accountView = "setPassword";
        draft.fields.clear();
      } else if (accountPanel() && recovery === pending) {
        pendingEmail = undefined;
        accountView = "setPassword";
      }
      return;
    }
    if (verifiedView !== "register" && !(verifiedView === "verifyPassword" && owner)) return;
    const type = verifiedView === "register" ? "signup" : "email";
    const signedIn = check(await client.auth.verifyOtp({...credentials, type}));
    const next = signedIn.session?.user;
    if (!next || owner && next.id !== owner) throw new Error("Unexpected session");
    if (type === "signup") setCooldown(await mailKey(credentials.email, true), 0);
    setUser(next);
    pendingEmail = undefined;
    address = "";
    passwordProof = {owner: next.id, expiresAt: Date.now() + passwordProofMs};
    accountView = accountPanel() && accountGeneration === generation
      && verifiedView === "verifyPassword" ? "setPassword" : "account";
    await onSignedIn();
    if (accountView === "account") finishSplashSignIn(generation);
  }

  async function savePassword(password) {
    if (recovery) {
      const pending = recovery;
      if (!pending.expiresAt || Date.now() >= pending.expiresAt) {
        showAccountView("resetPassword");
        result("passwordExpired", true);
        return;
      }
      check(await pending.auth.updateUser({password}));
      const draft = tabDrafts.get("login");
      if (draft?.recovery === pending) {
        disposeRecovery(pending);
        draft.recovery = undefined;
        draft.accountView = "password";
        draft.address = pending.email;
        draft.fields.clear();
        draft.notice = {key: "passwordReset"};
        return;
      }
      if (pending !== recovery) return;
      address = pending.email;
      showAccountView("password");
      result("passwordReset");
      return;
    }
    if (!hasPasswordProof()) {
      accountView = "verifyPassword";
      result("passwordExpired", true);
      return;
    }
    check(await client.auth.updateUser({password}));
    passwordProof = undefined;
    accountView = "account";
    result("passwordSaved");
  }

  async function loadPlayerId() {
    const owner = user.id;
    const generation = authGeneration;
    const row = check(await client.from(profiles).select("handle").eq("owner_id", owner).maybeSingle());
    if (user?.id !== owner || authGeneration !== generation) return;
    const next = row?.handle ?? null;
    if (playerId !== next) {
      playerId = next;
      friends?.refreshTown();
    }
    renderProfileName();
  }

  async function savePlayerId(value) {
    const owner = user.id;
    const generation = authGeneration;
    const handle = value.toLowerCase();
    const response = await client.from(profiles).insert({handle}).select("handle").single();
    if (user?.id !== owner || generation !== authGeneration) return;
    if (response.error?.code === "23505") {
      // Another device may have set this account's permanent ID first.
      await loadPlayerId();
      if (user?.id !== owner || generation !== authGeneration) return;
    } else {
      playerId = check(response).handle;
      friends?.refreshTown();
      renderProfileName();
    }
    return playerId;
  }

  async function choosePlayerId(value) {
    const handle = await savePlayerId(value);
    if (handle === undefined) return;
    if (!handle) return result("playerIdTaken", true);
    accountView = "account";
    result("playerIdSaved");
  }

  async function signOut() {
    if (play?.valid() && !play.blocked()) {
      await synchronize(true);
      if (syncState?.error && !["syncConflict", "importPending"].includes(syncState.key)) return;
      await play.release();
    }
    check(await client.auth.signOut({scope: "local"}));
    setUser(undefined);
  }

  function readRemote(owner, fields = metadata) {
    return client.from(table).select(fields).eq("owner_id", owner).maybeSingle();
  }

  async function loadRemote(owner) {
    const row = check(await readRemote(owner));
    if (user?.id === owner) remote = row;
  }

  function readBase() {
    try {
      const saved = JSON.parse(localStorage.getItem(baseKey) ?? "null");
      return typeof saved?.owner === "string" && typeof saved.revision === "string"
        && /^[a-f0-9]{64}$/.test(saved.digest) ? saved : null;
    } catch {
      return null;
    }
  }

  function remember(owner, row, digest, imported) {
    // A slower response must not clear the confirmation for a later import.
    if (imported && pendingImport() === imported) localStorage.removeItem(importKey);
    retryUploadAt = 0;
    const record = JSON.stringify({owner, revision: row.revision, digest});
    if (localStorage.getItem(baseKey) !== record) localStorage.setItem(baseKey, record);
    remote = row;
    syncState = {key: "synced"};
  }

  async function flushForHandoff() {
    if (busy || preview || historyRows || !user || !navigator.onLine) return false;
    const generation = authGeneration;
    if (syncPromise) await syncPromise;
    if (busy || generation !== authGeneration || !play.valid()) return false;
    checkpointRun();
    clearTimeout(urgentTimer);
    urgentTimer = undefined;
    urgentPending = false;
    // Flush pending data immediately, reusing the lease and revision when fresh.
    await synchronize(false, true);
    return generation === authGeneration && play.valid() && lastLocal &&
      sameProgress(lastLocal, readLocal()) && (!syncState || syncState.key === "synced");
  }

  function synchronize(force = false, important = false) {
    if (syncPromise) return syncPromise;
    if (!user) return;
    if (!navigator.onLine) {
      play?.offline();
      if (syncState?.key !== "syncOffline") {
        syncState = {key: "syncOffline"};
        render();
      }
      return;
    }

    const owner = user.id;
    const auth = authGeneration;
    const current = () => user?.id === owner && authGeneration === auth;
    let checked = false;
    const work = async () => {
      const imported = pendingImport();
      const entries = readLocal();
      const unchanged = lastLocal && sameProgress(entries, lastLocal);
      if (play && !force && !play.due()) {
        if (!play.valid() || unchanged || (!important && Date.now() - lastSync < 12000)) return;
      } else if (!play && !force && unchanged && Date.now() - lastSync < remoteInterval) return;
      checked = true;
      const previousState = syncState;
      syncState = {key: "syncBusy"};
      render();

      let row;
      if (play) {
        row = force || play.due() || remote === undefined ? await play.claim() : remote;
        if (!current()) return;
        if (row === undefined) {
          syncState = {key: "deviceLocked", error: true};
          return;
        }
        if (!force && unchanged && row?.revision === remote?.revision &&
            ["synced", "syncConflict", "importPending"].includes(previousState?.key)) {
          syncState = previousState;
          return;
        }
      } else {
        row = check(await readRemote(owner));
      }
      if (!current()) return;
      lastLocal = entries;
      lastSync = Date.now();
      const local = snapshot(entries);
      const digest = await progressDigest(local.data);
      const base = readBase();
      if (!current()) return;

      let cloudSave, cloudDigest;
      if (row && base?.owner === owner && row.revision === base.revision) {
        cloudDigest = base.digest;
      } else if (row) {
        const full = check(await readRemote(owner, metadata + ",save"));
        if (!current()) return;
        if (full) {
          const {save, ...info} = full;
          row = info;
          cloudSave = validateForSync(save);
          if (!cloudSave) return;
          cloudDigest = await progressDigest(cloudSave.data);
        } else {
          row = null;
        }
      }

      if (!current() || imported !== pendingImport() || !sameProgress(entries, readLocal())) {
        lastSync = 0;
        if (current()) queueImportant();
        return;
      }
      remote = row;
      const decision = reconcileProgress({owner, base, local: digest,
        cloud: row && {...row, digest: cloudDigest},
        // An explicit deletion of the last character on an already synced device
        // is progress too. A fresh browser can have only default-valued save keys.
        hasLocal: hasLocal(local) || Boolean(base?.owner === owner && entries.size)});
      // A guest may sign in from a live plaza. Leave it only when cloud
      // progress needs the character selector for a restore or a choice.
      if (guildReturn && dialog.open && !canManage() &&
          (decision === "restore" || decision === "conflict" || (imported && row && decision !== "adopt"))) {
        friendGame?.returnToSelect?.();
      }
      if (imported && row && decision !== "adopt") {
        syncState = {key: "importPending", error: true};
        return;
      }
      if (decision === "conflict") {
        syncState = {key: "syncConflict", error: true};
        if (play && !canManage()) play.reload();
      } else if (decision === "adopt") {
        remember(owner, row, digest, imported);
      } else if (decision === "upload") {
        if (!force && Date.now() < retryUploadAt) {
          lastLocal = undefined;
          syncState = previousState;
          return;
        }
        const valid = validateForSync(local);
        if (!valid) return;
        lastUpload = Date.now();
        const written = play ? await play.commit(row?.revision, valid) : await writeBackup(client, owner, row?.revision, valid);
        if (!current()) return;
        if (written) remember(owner, written, digest, imported);
        else {
          lastSync = 0;
          remote = undefined;
          syncState = {key: "syncConflict", error: true};
        }
      } else if (decision === "restore") {
        if (!canRestore() || document.visibilityState !== "visible") {
          syncState = {key: "syncPending"};
          if (play && !canManage()) play.reload();
          return;
        }
        const mayApply = () => current() && canRestore() && document.visibilityState === "visible" && (!play || play.valid());
        const peers = navigator.locks ? (await navigator.locks.query()).held.filter(lock => lock.name === `${baseKey}:tab`) : [];
        if (!mayApply() || peers.length > 1) {
          syncState = {key: peers.length > 1 ? "syncTab" : "syncPending"};
          return;
        }
        if (!cloudSave) {
          const full = check(await readRemote(owner, metadata + ",save"));
          if (full?.revision !== row.revision || !mayApply()) {
            lastSync = 0;
            return;
          }
          cloudSave = validateForSync(full.save);
          if (!cloudSave) return;
        }
        await restore(cloudSave, entries, mayApply);
        if (current()) remember(owner, row, cloudDigest, imported);
      } else {
        syncState = undefined;
      }
    };

    syncPromise = Promise.resolve().then(() => navigator.locks && !play
      ? navigator.locks.request(`${baseKey}:sync`, {ifAvailable: true}, lock => lock && work())
      : work()
    ).catch(error => {
      if (current()) {
        lastLocal = undefined;
        const key = guardError(error);
        if (key) retryUploadAt = Date.now() + 60000;
        else remote = undefined;
        syncState = {key: key ?? (navigator.onLine ? "connection" : "syncOffline"), error: true,
          detail:key === "assetsRejected" ? rejectedDetail(error.message) : undefined};
      }
    }).finally(() => {
      syncPromise = undefined;
      if (current() && checked) play?.ready(syncState?.key === "connection");
      if (current() && checked) { finishGuildAccount(); enterCharacters(); }
      if (checked) render();
      if (urgentPending && !busy) queueImportant();
    });
    return syncPromise;
  }

  function validateForSync(save) {
    try {
      return validate(save);
    } catch {
      syncState = {key: "invalidSave", error: true};
      return null;
    }
  }

  function queueImportant() {
    if (!user || !navigator.onLine || (play && (!play.valid() || play.transferring()))) return;
    urgentPending = true;
    if (busy || syncPromise || urgentTimer !== undefined) return;
    // Take the snapshot after the whole event (inventory, character, pets)
    // and coalesce rapid bursts without resetting the trailing deadline.
    urgentTimer = setTimeout(() => {
      urgentTimer = undefined;
      if (busy || syncPromise) return;
      urgentPending = false;
      if (!preview && !historyRows) void synchronize(false, true);
    }, Math.max(0, lastUpload + 2000 - Date.now()));
  }

  function scheduleSync(event) {
    if (!user || busy || play?.transferring()) return;
    if (play && document.hidden && !play.valid()) return;
    if (play && (preview || historyRows || (accountPanel() && accountView !== "account"))) {
      if (play.due() && !document.hidden && navigator.onLine) {
        void play.claim().then(() => play.ready()).catch(() => {});
      }
      return;
    }
    if (!preview && (!accountPanel() || accountView === "account")
        && (document.visibilityState === "visible" || event?.type === "visibilitychange")) {
      const returnedToMenu = syncState?.key === "syncPending" && canRestore();
      void synchronize(returnedToMenu || event?.type === "online" || event?.type === "visibilitychange");
    }
  }

  function previewUpload() {
    const previous = readLocal();
    const save = snapshot(previous);
    if (!hasLocal(save)) {
      result("emptyLocal", true);
      return;
    }
    preview = {mode: "upload", save: validate(save), owner: user.id, row: remote, previous};
  }

  async function previewRestore(revision) {
    const owner = user.id;
    const generation = accountGeneration;
    const previous = readLocal();
    const fields = metadata + ",save";
    const row = check(await (revision
      ? client.from("ro_cloud_history").select(fields).eq("owner_id", owner).eq("revision", revision).maybeSingle()
      : readRemote(owner, fields)));
    if (!dialog.open || accountGeneration !== generation || user?.id !== owner) return;
    if (!row) {
      if (revision) await loadHistory();
      else remote = null;
      return;
    }
    const {save, ...latest} = row;
    if (!revision) remote = latest;
    try {
      preview = {mode: revision ? "history" : "restore", owner, row: latest, save: validate(save), previous, head: remote?.revision};
    } catch {
      result("invalidSave", true);
    }
  }

  async function confirmPreview() {
    const selected = preview;
    if (user?.id !== selected.owner || !canManage()) return;
    preview = undefined;
    const imported = pendingImport();
    if (selected.mode !== "upload") {
      const current = readLocal();
      if (!sameProgress(current, selected.previous)) {
        result("localChanged", true);
        return;
      }
      const generation = accountGeneration;
      const isCurrent = () => dialog.open && accountGeneration === generation && user?.id === selected.owner
        && canManage() && (!play || play.valid());
      const digest = await progressDigest(selected.save.data);
      let head = selected.row;
      const restoreHistory = async () => {
        head = await play.commit(selected.head, null, true, selected.row.revision);
        if (!head) throw new Error("Cloud history changed");
      };
      try {
        await restore(selected.save, current, isCurrent, link => { backupLink = link; },
          selected.mode === "history" ? restoreHistory : undefined);
      } catch (error) {
        if (head) throw error;
        historyRows = undefined;
        await loadRemote(selected.owner);
        result("uploadConflict", true);
        return;
      }
      historyRows = undefined;
      if (user?.id === selected.owner) remember(selected.owner, head, digest, imported);
      if (isCurrent()) result(selected.mode === "history" ? "restoredVersion" : "completeRestore");
      return;
    }
    const digest = await progressDigest(selected.save.data);
    if (user?.id !== selected.owner || imported !== pendingImport() || !sameProgress(selected.previous, readLocal())) {
      result("localChanged", true);
      return;
    }
    const row = play ? await play.commit(selected.row?.revision, selected.save, true)
      : await writeBackup(client, selected.owner, selected.row?.revision, selected.save);
    if (user?.id !== selected.owner) return;
    if (row) {
      remember(selected.owner, row, digest, imported);
      result("completeUpload");
    } else {
      remote = undefined;
      try {
        await loadRemote(selected.owner);
      } finally {
        if (user?.id === selected.owner) result("uploadConflict", true);
      }
    }
  }

  close.onclick = () => dialog.close();
  dialog.addEventListener("keydown", event => event.stopPropagation());
  dialog.addEventListener("close", () => {
    if (splashTab === "guest" && !dialog.open) resetAccountView();
  });
  function returnToGuild() {
    const resume = guildReturn.resume;
    guildReturn = undefined;
    dialog.close();
    resume();
  }

  function finishGuildAccount() {
    // Only the account dialog opened from Guild can consume this return.
    // Keep the existing conflict, import and device handoff UI in front.
    if (!guildReturn || !dialog.open || !user || accountView !== "account" ||
        busy || syncPromise || preview || historyRows || notice?.error ||
        !play.valid() || play.blocked() || play.transferring()) return;
    if (guildReturn.login && syncState && syncState.key !== "synced") return;
    returnToGuild();
  }

  function openGuildAccount(resume) {
    if (dialog.open || busy || (!canManage() && !["plaza", "town"].includes(friendGame?.scene().place))) return false;
    showAccountDialog({resume, login: !user});
    return true;
  }

  function openAccount() {
    if (!canManage() || dialog.open || busy) return;
    showAccountDialog();
  }

  function showAccountDialog(fromGuild) {
    selectSplashTab("guest");
    resetAccountView();
    guildReturn = fromGuild;
    if (fromGuild && !fromGuild.login) accountView = "playerId";
    dialog.showModal();
    title.focus();
    render();
    if (accountView === "playerId") content.querySelector("input")?.focus();
    else void run(connect);
  }
  splashPanels.guest.setAttribute("role", "tabpanel");
  splashPanels.guest.setAttribute("aria-labelledby", guestTab.id);
  splashTabs.hidden = false;
  selectAccount.hidden = false;
  for (const button of openers) {
    button.onkeydown = event => event.stopPropagation();
    button.onclick = openAccount;
  }
  for (const tab of tabs) tab.onclick = () => switchTab(tab.dataset.cloudTab);
  splashTabs.addEventListener("keydown", event => {
    event.stopPropagation();
    const current = tabs.indexOf(document.activeElement);
    let next;
    switch (event.key) {
      case "ArrowLeft": next = (current + tabs.length - 1) % tabs.length; break;
      case "ArrowRight": next = (current + 1) % tabs.length; break;
      case "Home": next = 0; break;
      case "End": next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    tabs[next].focus();
    switchTab(tabs[next].dataset.cloudTab);
  });
  for (const key of ["login", "register"]) {
    splashPanels[key].addEventListener("keydown", event => event.stopPropagation());
  }
  // The legacy title screen also clicks Play for Enter or Space.
  for (const button of startButtons) {
    button.addEventListener("click", event => {
      if (splashTab !== "guest" || (user && play && !play.valid())) event.stopImmediatePropagation();
      else clearTabDrafts();
    }, true);
  }
  window.addEventListener("ro-lang", render);
  window.addEventListener("online", scheduleSync);
  window.addEventListener("ro-save-important", queueImportant);
  if (config.confirmedImports) window.addEventListener("ro-local-save-replaced", () => {
    try {
      localStorage.setItem(importKey, crypto.randomUUID());
    } catch {
      // With no room for a marker, discard the common base to force a conflict.
      localStorage.removeItem(baseKey);
    }
    lastLocal = undefined;
    lastSync = 0;
    if (user && remote) {
      syncState = {key: "importPending", error: true};
      render();
    }
  });
  window.addEventListener("ro-local-save-imported", scheduleSync);
  document.addEventListener("visibilitychange", scheduleSync);
  window.setInterval(scheduleSync, syncInterval);
  if (navigator.locks) {
    let tabLock;
    const registerTab = () => {
      tabLock = new AbortController();
      const {signal} = tabLock;
      const hold = () => new Promise(resolve => signal.addEventListener("abort", resolve, {once: true}));
      void navigator.locks.request(`${baseKey}:tab`, {mode: "shared", signal}, hold).catch(() => {});
    };
    registerTab();
    window.addEventListener("pageshow", event => { if (event.persisted) registerTab(); });
    window.addEventListener("pagehide", () => tabLock.abort());
  }
  if (config.preferLogin) selectSplashTab("login", false);
  else render();

  // Let the guest tab remain usable while the saved session is checked.
  if (config.preferLogin || localStorage.getItem(storageKey)) {
    let queued;
    const deferPlay = event => {
      event.stopImmediatePropagation();
      queued = event.currentTarget;
    };
    for (const button of startButtons) button.addEventListener("click", deferPlay, true);
    void run(connect).finally(() => {
      for (const button of startButtons) button.removeEventListener("click", deferPlay, true);
      if (!dialog.open && splashTab === "guest") queued?.click();
    });
  }
}
