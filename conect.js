const pino = require('pino')
const readline = require('readline')
const { Boom } = require('@hapi/boom')
const fs = require('fs')
const path = require('path')
const chalkImport = require('chalk')
const chalk = chalkImport.default || chalkImport
const cfonts = require('cfonts')
const SESSION_DIR = path.join(__dirname, './database/qrcode')
const logger = pino({ level: 'silent' })

const yellow = chalk.yellowBright
const cyan = chalk.cyanBright
const green = chalk.greenBright
const red = chalk.redBright
const gray = chalk.gray

//=================[ BANNER ]=================//

const banner = cfonts.render('DATAPRIME V1', {
font: 'block',
align: 'center',
gradient: ['yellow', 'white']
})

const infoBox =   `
${yellow('CRIADOR: +55 13 97422-0252')}   
${cyan('INSTAGRAM: @coringa_do171')}   
${green('DATAPRIME V1')} 
`

function showBanner() {
console.clear()
console.log(banner.string)
console.log(infoBox)
}
//==================================//
const rl = readline.createInterface({
input: process.stdin,
output: process.stdout
})

function ask(question) {
return new Promise(resolve =>
rl.question(yellow(question), answer =>
resolve(answer.trim())
)
)
}

function sessionExists() {
return fs.existsSync(SESSION_DIR) &&
fs.readdirSync(SESSION_DIR).length > 0
}

function clearSession() {
if (fs.existsSync(SESSION_DIR)) {
fs.rmSync(SESSION_DIR, { recursive: true, force: true })
}
}

async function start() {
showBanner()

const {
default: makeWASocket,
useMultiFileAuthState,
fetchLatestBaileysVersion,
makeCacheableSignalKeyStore,
DisconnectReason
} = await import('@whiskeysockets/baileys')

if (!fs.existsSync(SESSION_DIR)) {
fs.mkdirSync(SESSION_DIR, { recursive: true })
}

const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR)
const { version } = await fetchLatestBaileysVersion()
const sock = makeWASocket({
version,
printQRInTerminal: false,
logger,
browser: ['Windows', 'Chrome', '10.0'],
auth: {
creds: state.creds,
keys: makeCacheableSignalKeyStore(state.keys, logger)
}
})

sock.ev.on('creds.update', saveCreds)

let askingNumber = false

if (!sessionExists()) {
askingNumber = true
const phone = await ask('\n📱 Coloque o número de telefone que deseja conectar o bot exemplo 5513974220252: ')
askingNumber = false
try {
const code = await sock.requestPairingCode(phone)
console.log('\n🔐 Código de Pareamento:')
console.log(yellow(`➡ ${code}\n`))
} catch (err) {
console.log(red('\nErro ao gerar código.\n'))
clearSession()
return start()
}
}

sock.ev.on('connection.update', async (update) => {
const { connection, lastDisconnect } = update

if (!askingNumber && connection) {
console.log(gray(`Status: ${connection}`))
}

if (connection === 'open') {
console.log(green('\n✅ Bot conectado com sucesso!\n'))
rl.close()
}

if (connection === 'close') {
const statusCode =
new Boom(lastDisconnect?.error)?.output?.statusCode
console.log(red('\n❌ Conexão encerrada.\n'))

if (
statusCode === DisconnectReason.loggedOut ||
statusCode === 401 ||
statusCode === 403 ||
!statusCode
) {
console.log(red('Sessão inválida. Limpando pasta qrcode...\n'))
clearSession()
setTimeout(start, 2000)
return
}

console.log(cyan('Reconectando...\n'))
setTimeout(start, 3000)
}
})

return sock
}

module.exports = start