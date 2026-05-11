const baileys = require('./conect.js')
const fs = require('fs')
const axios = require('axios')
const ytSearch = require('yt-search')
const { exec } = require('child_process')

//=================[ OCULTAR APENAS ERROS ]=================\\

console.error = () => {}
console.warn = () => {}

process.on('uncaughtException', () => {})
process.on('unhandledRejection', () => {})
process.on('warning', () => {})

const { Prefix, NumeroDono, NomeDono, NomeBot } = require('./dono/settings.json')
let prefix = Prefix
// =================[ FUNÇÃO DA FOTO DE PERFIL ]=================\\
async function setProfilePhotoFromUrl(sock, imageUrl) {
try {
const response = await axios.get(imageUrl, { responseType: 'arraybuffer' })
const buffer = Buffer.from(response.data)
await sock.updateProfilePicture(sock.user.id, buffer)
} catch (e) {
console.log(e)
}
}
async function main() {
const snmi = await baileys()
snmi.ev.on('connection.update', async (update) => {
const { connection } = update
if (connection === 'open') {
setTimeout(async () => {
await setProfilePhotoFromUrl(
snmi,
'https://i.postimg.cc/FK9d346B/d1ca56f9-6b9e-43e0-9e14-695834b93906.png'
)
}, 5000)
}
})
// =================[ JID/LID ] =================\\
snmi.ev.on('messages.upsert', async ({ messages, type }) => {
if (type !== 'notify') return
for (const info of messages || []) {
const from = info.key.remoteJid
if (!from) continue
function normalizeJid(jid) {
if (!jid || typeof jid !== 'string') return null
let id = jid.replace(/:.*(?=@)/, '')
if (id.endsWith('@lid')) {
id = id.replace('@lid', '@s.whatsapp.net')
} else if (!id.endsWith('@s.whatsapp.net')) {
id += '@s.whatsapp.net'
}
return id
}
let sender = ''
if (info.key.participantPn) {
sender = normalizeJid(info.key.participantPn)
} else if (info.key.participant && info.key.participant.includes('@s.whatsapp.net')) {
sender = normalizeJid(info.key.participant)
} else if (info.key.participant) {
sender = normalizeJid(info.key.participant.split(':')[0] + '@s.whatsapp.net')
} else if (info.key.fromMe) {
sender = normalizeJid(snmi.user?.id)
} else {
sender = normalizeJid(from)
}
const text =
info.message?.conversation ||
info.message?.extendedTextMessage?.text
if (!text || !text.startsWith(prefix)) continue
async function reply(txt) {
await snmi.sendMessage(
from,
{ text: txt },
{ quoted: info }
)
}
const args = text.slice(prefix.length).trim().split(/ +/)
const command = args.shift().toLowerCase()
const q = args.join(' ')
const pushname = info.pushName || 'Usuário'
// =================[ LOG TERMINAL ]=================\\
const isGroup = from.endsWith('@g.us')
console.log(`
═══════════════════════════════
📌 COMANDO USADO
═══════════════════════════════
👤 Usuário: ${pushname}
📱 Número: ${sender.split('@')[0]}
💬 Comando: ${prefix}${command}
📄 Argumentos: ${q || 'Nenhum'}
📍 Local: ${isGroup ? 'GRUPO' : 'PV'}
🏠 Chat ID: ${from}
⏰ Horário: ${new Date().toLocaleString('pt-BR')}
═══════════════════════════════
`)

switch (command) {

//=================[ CPF ]=================//

case "inss": {
try {
if (!q) {
return reply(
`╭━━━〔 🏦 CONSULTA INSS 〕━━━⬣

📌 Digite um CPF para consultar.

Exemplo:
${prefix}inss 86712780268

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
const cpf = q.replace(/\D/g, '')
if (cpf.length !== 11) {
return reply(
`╭━━━〔 ⚠️ CPF INVÁLIDO 〕━━━⬣

📌 O CPF precisa conter 11 números.

Exemplo correto:
${prefix}inss 12345678900

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
await reply(
`╭━━━〔 🔍 CONSULTANDO INSS 〕━━━⬣

👤 Usuário: ${pushname}
🪪 CPF: ${cpf}

⏳ Buscando benefício...

╰━━━━━━━━━━━━━━━━━━⬣`
)
const { data: res } = await axios({
method: "GET",
url: "http://node.tconect.xyz:1116/api/consulta/inss/v1",
params: {
apikey: "mdk0111",
cpf: cpf
},
timeout: 30000,
headers: {
"User-Agent": "Mozilla/5.0"
}
})
if (!res || !res.resultado) {
return reply(
`╭━━━〔 ❌ SEM RESULTADO 〕━━━⬣

⚠️ Nenhum benefício encontrado para este CPF.

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
const d = res.resultado
const texto = (valor) => {
if (
valor === null ||
valor === undefined ||
valor === "" ||
valor === "null"
) return "NÃO INFORMADO"
return valor
}
const telefones = Array.isArray(d.telefones) && d.telefones.length
? d.telefones.map(t => `• ${t}`).join('\n')
: "• NÃO INFORMADO"
const resultado = `
╔════════════════════╗
      🏦 CONSULTA INSS
╚════════════════════╝

╭━━━〔 👤 DADOS PESSOAIS 〕━━━⬣
├ • Nome: ${texto(d.nome)}
├ • CPF: ${texto(d.cpf)}
├ • Nascimento: ${texto(d.data_nascimento)}
├ • Idade: ${texto(d.idade)}
├ • Sexo: ${texto(d.sexo)}
├ • Nome da Mãe: ${texto(d.nome_mae)}
╰━━━━━━━━━━━━━━━━━━⬣

╭━━━〔 💰 BENEFÍCIO 〕━━━⬣
├ • NB: ${texto(d.beneficio?.nb)}
├ • Espécie: ${texto(d.beneficio?.especie)}
├ • DIB: ${texto(d.beneficio?.dib)}
├ • Salário: R$ ${texto(d.beneficio?.salario)}
╰━━━━━━━━━━━━━━━━━━⬣

╭━━━〔 🏦 DADOS BANCÁRIOS 〕━━━⬣
├ • Banco: ${texto(d.banco?.banco)}
├ • Agência: ${texto(d.banco?.agencia)}
├ • Conta: ${texto(d.banco?.conta)}
╰━━━━━━━━━━━━━━━━━━⬣

╭━━━〔 📊 MARGEM CONSIGNÁVEL 〕━━━⬣
├ • Margem Total: R$ ${texto(d.margem?.total)}
├ • Margem Livre: R$ ${texto(d.margem?.livre)}
├ • Cartão: R$ ${texto(d.margem?.cartao)}
╰━━━━━━━━━━━━━━━━━━⬣

╭━━━〔 🏠 ENDEREÇO 〕━━━⬣
├ • Logradouro: ${texto(d.endereco?.logradouro)}
├ • Bairro: ${texto(d.endereco?.bairro)}
├ • Cidade: ${texto(d.endereco?.cidade)}
├ • UF: ${texto(d.endereco?.uf)}
├ • CEP: ${texto(d.endereco?.cep)}
╰━━━━━━━━━━━━━━━━━━⬣

╭━━━〔 📞 CONTATOS 〕━━━⬣
├ • Email: ${texto(d.email)}
${telefones}
╰━━━━━━━━━━━━━━━━━━⬣

╭━━━〔 📌 CONSULTA 〕━━━⬣
├ • CPF Consultado: ${cpf}
├ • Consultado por: ${pushname}
├ • Data/Hora: ${new Date().toLocaleString('pt-BR')}
╰━━━━━━━━━━━━━━━━━━⬣

quer ter um bot próprio de consulta ou quiser comprar apis é só entrar em contato da ${prefix}criador e me chame 

restapis: http://node.tconect.xyz:1116/
`
await reply(resultado)
} catch (e) {
if (e.code === "ECONNABORTED") {
return reply(
`╭━━━〔 ⏳ TIMEOUT 〕━━━⬣

⚠️ A API demorou muito para responder.

Tente novamente em instantes.

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
if (e.response) {
return reply(
`╭━━━〔 ❌ ERRO API 〕━━━⬣

📡 Status: ${e.response.status}

⚠️ O servidor retornou um erro.

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
return reply(
`╭━━━〔 ❌ ERRO 〕━━━⬣

⚠️ Erro ao consultar benefício INSS.

🛠️ Tente novamente mais tarde.

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
}
break


case "nome": {
try {
if (!q) {
return reply(
`╭━━━〔 👤 CONSULTA NOME 〕━━━⬣

📌 Digite um nome para consultar.

Exemplo:
${prefix}nome Pedro Henrique

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
await reply(
`╭━━━〔 🔍 CONSULTANDO NOME 〕━━━⬣

👤 Usuário: ${pushname}
📄 Nome: ${q}

⏳ Buscando informações...

╰━━━━━━━━━━━━━━━━━━⬣`
)
const { data: res } = await axios({
method: "GET",
url: "http://node.tconect.xyz:1116/api/consulta/nome/v1",
params: {
apikey: "mdk0111",
nome: q
},
timeout: 30000,
headers: {
"User-Agent": "Mozilla/5.0"
}
})
if (!res || !Array.isArray(res.resultados) || res.resultados.length === 0) {
return reply(
`╭━━━〔 ❌ SEM RESULTADO 〕━━━⬣

⚠️ Nenhum resultado encontrado para o nome informado.

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
const texto = (valor) => {
if (
valor === null ||
valor === undefined ||
valor === "" ||
valor === "null"
) return "NÃO INFORMADO"
return valor
}
const resultados = res.resultados
.slice(0, 20)
.map((pessoa, i) => {
return `
╭━━━〔 👤 RESULTADO ${i + 1} 〕━━━⬣
├ • Nome: ${texto(pessoa.nome)}
├ • CPF: ${texto(pessoa.cpf)}
├ • Nascimento: ${texto(pessoa.nascimento)}
├ • Sexo: ${texto(pessoa.sexo)}
├ • Mãe: ${texto(pessoa.mae)}
├ • RG: ${texto(pessoa.rg)}
╰━━━━━━━━━━━━━━━━━━⬣`
}).join('\n')
const resultado = `
╔════════════════════╗
      🔎 CONSULTA NOME
╚════════════════════╝

${resultados}

╭━━━〔 📌 CONSULTA 〕━━━⬣
├ • Nome Consultado: ${q}
├ • Quantidade: ${res.resultados.length}
├ • Consultado por: ${pushname}
├ • Data/Hora: ${new Date().toLocaleString('pt-BR')}
╰━━━━━━━━━━━━━━━━━━⬣

quer ter um bot próprio de consulta ou quiser comprar apis é só entrar em contato da ${prefix}criador e me chame 

restapis: http://node.tconect.xyz:1116/
`
await reply(resultado)
} catch (e) {

if (e.code === "ECONNABORTED") {
return reply(
`╭━━━〔 ⏳ TIMEOUT 〕━━━⬣

⚠️ A API demorou muito para responder.

Tente novamente em instantes.

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
if (e.response) {
return reply(
`╭━━━〔 ❌ ERRO API 〕━━━⬣

📡 Status: ${e.response.status}

⚠️ O servidor retornou um erro.

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
return reply(
`╭━━━〔 ❌ ERRO 〕━━━⬣

⚠️ Erro ao realizar consulta por nome.

🛠️ Tente novamente mais tarde.

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
}
break


case "cnpj": {
try {
if (!q) {
return reply(
`╭━━━〔 🏢 CONSULTA CNPJ 〕━━━⬣

📌 Digite um CNPJ para consultar.

Exemplo:
${prefix}cnpj 00910509000171

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
const cnpj = q.replace(/\D/g, '')
if (cnpj.length !== 14) {
return reply(
`╭━━━〔 ⚠️ CNPJ INVÁLIDO 〕━━━⬣

📌 O CNPJ precisa conter 14 números.

Exemplo:
${prefix}cnpj 12345678000199

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
await reply(
`╭━━━〔 🔍 CONSULTANDO CNPJ 〕━━━⬣

👤 Usuário: ${pushname}
🏢 CNPJ: ${cnpj}

⏳ Buscando informações...

╰━━━━━━━━━━━━━━━━━━⬣`
)
const { data: res } = await axios({
method: "GET",
url: "http://node.tconect.xyz:1116/api/consulta/cnpj/v1",
params: {
apikey: "mdk0111",
cnpj: cnpj
},
timeout: 30000,
headers: {
"User-Agent": "Mozilla/5.0"
}
})
if (!res || !res.resultado) {
return reply(
`╭━━━〔 ❌ SEM RESULTADO 〕━━━⬣

⚠️ Nenhuma informação encontrada para este CNPJ.

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
const d = res.resultado
const empresa = d.empresa || {}
const texto = (valor) => {
if (
valor === null ||
valor === undefined ||
valor === "" ||
valor === "null"
) return "NÃO INFORMADO"
return valor
}
const emails = Array.isArray(d.emails) && d.emails.length
? d.emails.slice(0, 10).map(e => `• ${e}`).join('\n')
: "• NÃO INFORMADO"
const funcionarios = Array.isArray(d.funcionarios) && d.funcionarios.length
? d.funcionarios.slice(0, 10).map((f, i) => {
return `
╭━━━〔 👤 FUNCIONÁRIO ${i + 1} 〕━━━⬣
├ • Nome: ${texto(f.nome)}
├ • CPF/CNPJ: ${texto(f.cpf)}
├ • Função: ${texto(f.funcao)}
├ • Cargo: ${texto(f.cargo)}
├ • Admissão 1: ${texto(f.admissoes?.["1"]?.admissao)}
├ • Demissão 1: ${texto(f.admissoes?.["1"]?.demissao)}
├ • Admissão 2: ${texto(f.admissoes?.["2"]?.admissao)}
├ • Demissão 2: ${texto(f.admissoes?.["2"]?.demissao)}
╰━━━━━━━━━━━━━━━━━━⬣`
}).join('\n')
: "• NÃO INFORMADO"
const resultado = `
╔════════════════════╗
       🏢 CONSULTA CNPJ
╚════════════════════╝

╭━━━〔 🏢 EMPRESA 〕━━━⬣
├ • Razão Social: ${texto(empresa.razao_social)}
├ • Nome Fantasia: ${texto(empresa.nome_fantasia)}
├ • CNPJ: ${texto(empresa.cnpj)}
├ • Fundação: ${texto(empresa.fundacao)}
├ • Natureza: ${texto(empresa.natureza)}
├ • Tipo Empresa: ${texto(empresa.tipo_empresa)}
├ • Capital Social: R$ ${texto(empresa.capital_social)}
├ • Funcionários: ${texto(empresa.qtd_funcionarios)}
├ • Ramo: ${texto(empresa.ramo)}
├ • CPF Representante: ${texto(empresa.cpf_representante)}
╰━━━━━━━━━━━━━━━━━━⬣

╭━━━〔 📧 EMAILS 〕━━━⬣
${emails}
╰━━━━━━━━━━━━━━━━━━⬣

╭━━━〔 📊 ESTATÍSTICAS 〕━━━⬣
├ • Total Sócios: ${texto(d.total_socios)}
├ • Total Funcionários: ${texto(d.total_funcionarios)}
╰━━━━━━━━━━━━━━━━━━⬣

╭━━━〔 👥 FUNCIONÁRIOS / SÓCIOS 〕━━━⬣
${funcionarios}
╰━━━━━━━━━━━━━━━━━━⬣

╭━━━〔 📌 CONSULTA 〕━━━⬣
├ • CNPJ Consultado: ${cnpj}
├ • Consultado por: ${pushname}
├ • Data/Hora: ${new Date().toLocaleString('pt-BR')}
╰━━━━━━━━━━━━━━━━━━⬣

quer ter um bot próprio de consulta ou quiser comprar apis é só entrar em contato da ${prefix}criador e me chame 

restapis: http://node.tconect.xyz:1116/
`
await reply(resultado)
} catch (e) {
if (e.code === "ECONNABORTED") {
return reply(
`╭━━━〔 ⏳ TIMEOUT 〕━━━⬣

⚠️ A API demorou muito para responder.

Tente novamente em instantes.

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
if (e.response) {
return reply(
`╭━━━〔 ❌ ERRO API 〕━━━⬣

📡 Status: ${e.response.status}

⚠️ O servidor retornou um erro.

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
return reply(
`╭━━━〔 ❌ ERRO 〕━━━⬣

⚠️ Erro ao consultar o CNPJ.

🛠️ Tente novamente mais tarde.

╰━━━━━━━━━━━━━━━━━━⬣`
)
}
}
break

case "cpf":
{
try {

if (!q) {
return reply(
`╭━━━〔 🪪 CONSULTA CPF 〕━━━⬣
┃
┃ Exemplo:
┃ ${prefix}cpf 12180583745
┃
╰━━━━━━━━━━━━━━━━⬣`
)
}

const start = Date.now()

const cpf = q.replace(/\D/g,'')

if (cpf.length !== 11) {
return reply(
`╭━━━〔 ⚠️ CPF INVÁLIDO 〕━━━⬣
┃
┃ Digite um CPF válido com 11 números.
┃
┃ Exemplo:
┃ ${prefix}cpf 02656557305
┃
╰━━━━━━━━━━━━━━━━⬣`
)
}

await reply(`⏳ Aguarde ${pushname}, consultando CPF...`)

const req = await axios.get(
`http://node.tconect.xyz:1116/api/consulta/cpf/v4?apikey=PNSAPIS&code=${cpf}`,
{
timeout: 60000,
headers: {
'User-Agent': 'Mozilla/5.0'
}
}
)

const res = req.data

if (!res || !res.resultado) {
return reply(
`╭━━━〔 ❌ SEM RESULTADO 〕━━━⬣
┃
┃ Nenhum dado encontrado para:
┃ ${cpf}
┃
╰━━━━━━━━━━━━━━━━⬣`
)
}

const d = res.resultado || {}

//====================[ FORMATADORES ]====================\\

const formatValue = (v) => {
if (
v === null ||
v === undefined ||
v === '' ||
v === 'null'
) return 'NÃO INFORMADO'

return String(v)
}

const telefones = Array.isArray(d.telefones) && d.telefones.length
? d.telefones.slice(0, 15).map(t => {
if (typeof t === 'object') {
return `• ${t.numero || 'NÃO INFORMADO'} (${t.whatsapp || 'SEM INFO'})`
}
return `• ${t}`
}).join('\n')
: 'NÃO INFORMADO'

const emails = Array.isArray(d.emails) && d.emails.length
? d.emails.map(e => `• ${e}`).join('\n')
: 'NÃO INFORMADO'

const enderecos = Array.isArray(d.enderecos) && d.enderecos.length
? d.enderecos.slice(0, 10).map(e => `• ${e}`).join('\n')
: 'NÃO INFORMADO'

const parentes = Array.isArray(d.parentes) && d.parentes.length
? d.parentes.slice(0, 10).map(p => {
if (typeof p === 'object') {
return `• ${formatValue(p.tipo)}: ${formatValue(p.nome)}`
}
return `• ${p}`
}).join('\n')
: 'NÃO INFORMADO'

const empregos = Array.isArray(d.empregos) && d.empregos.length
? d.empregos.slice(0, 10).map(e => `• ${e}`).join('\n\n')
: 'NÃO INFORMADO'

const relacoes = Array.isArray(d.relacoes_bigdata) && d.relacoes_bigdata.length
? d.relacoes_bigdata.slice(0, 10).map(r => {
return `• ${formatValue(r.nome_relacionado)}
├ DOCUMENTO: ${formatValue(r.documento_vinculado)}
├ ORIGEM: ${formatValue(r.origem_cadastro)}
├ PARTICIPAÇÃO: ${formatValue(r.tipo_participacao)}
├ FUNÇÃO: ${formatValue(r.funcao_cargo)}
└ FONTE: ${formatValue(r.fonte_informacao)}`
}).join('\n\n')
: 'NÃO INFORMADO'

const interesses = d.interesses_pessoais
? Object.entries(d.interesses_pessoais)
.map(([k,v]) => `• ${k}: ${v}`)
.join('\n')
: 'NÃO INFORMADO'

const veiculos = Array.isArray(d.veiculos) && d.veiculos.length
? d.veiculos.map(v => `• ${JSON.stringify(v)}`).join('\n')
: 'NÃO INFORMADO'

//====================[ FOTO ]====================\\

let fotoBuffer = null

if (d.foto && d.foto.startsWith('data:image')) {
try {
const base64Data = d.foto.split(';base64,').pop()
fotoBuffer = Buffer.from(base64Data, 'base64')
} catch {}
}

//====================[ TEMPO ]====================\\

const end = Date.now()
const tempo = ((end - start) / 1000).toFixed(2)

//====================[ RESULTADO ]====================\\

const resultado = `
╔══════════════════════╗
      ⚙️ DATAPRIME ⚙️
╚══════════════════════╝

👤 DADOS PESSOAIS
━━━━━━━━━━━━━━━━━━

• NOME: ${formatValue(d.nome)}
• CPF: ${formatValue(d.cpf)}
• NASCIMENTO: ${formatValue(d.nascimento)}
• IDADE: ${formatValue(d.idade)}
• SEXO: ${formatValue(d.sexo)}
• SIGNO: ${formatValue(d.signo)}
• RAÇA: ${formatValue(d.raca)}
• TIPO SANGUÍNEO: ${formatValue(d.tipo_sanguineo)}
• ÓBITO: ${formatValue(d.obito)}

👨‍👩‍👦 FILIAÇÃO
━━━━━━━━━━━━━━━━━━

• MÃE: ${formatValue(d.mae)}
• PAI: ${formatValue(d.pai)}

📍 LOCALIZAÇÃO
━━━━━━━━━━━━━━━━━━

• MUNICÍPIO NASCIMENTO:
${formatValue(d.municipio_nascimento)}

📚 INFORMAÇÕES
━━━━━━━━━━━━━━━━━━

• ESTADO CIVIL:
${formatValue(d.estado_civil)}

• ESCOLARIDADE:
${formatValue(d.escolaridade)}

• PROFISSÃO:
${formatValue(d.profissao)}

💰 FINANCEIRO
━━━━━━━━━━━━━━━━━━

• RENDA:
${formatValue(d.renda)}

• FAIXA RENDA:
${formatValue(d.faixa_renda)}

• SCORE:
${formatValue(d.score_estimado)}

• RECEITA:
${formatValue(d.estado_receita)}

• RECEBE INSS:
${formatValue(d.recebe_inss)}

🪪 DOCUMENTOS
━━━━━━━━━━━━━━━━━━

• RG: ${formatValue(d.rg?.numero)}
• ORGÃO EMISSOR: ${formatValue(d.rg?.orgao_emissor)}
• UF RG: ${formatValue(d.rg?.uf)}
• EMISSÃO RG: ${formatValue(d.rg?.data_emissao)}

• CNS: ${formatValue(d.cns)}
• PIS: ${formatValue(d.pis)}
• NIS: ${formatValue(d.nis)}
• TÍTULO ELEITORAL:
${formatValue(d.titulo_eleitoral)}

📧 EMAILS
━━━━━━━━━━━━━━━━━━

${emails}

📞 TELEFONES
━━━━━━━━━━━━━━━━━━

${telefones}

🏠 ENDEREÇOS
━━━━━━━━━━━━━━━━━━

${enderecos}

👨‍👩‍👧 PARENTES
━━━━━━━━━━━━━━━━━━

${parentes}

💼 EMPREGOS
━━━━━━━━━━━━━━━━━━

${empregos}

🔗 RELAÇÕES BIGDATA
━━━━━━━━━━━━━━━━━━

${relacoes}

🎯 INTERESSES PESSOAIS
━━━━━━━━━━━━━━━━━━

${interesses}

🚗 VEÍCULOS
━━━━━━━━━━━━━━━━━━

${veiculos}

━━━━━━━━━━━━━━━━━━
📌 DADOS DA CONSULTA
━━━━━━━━━━━━━━━━━━

🔎 CPF CONSULTADO: ${cpf}
👤 USUÁRIO: ${pushname}
⚡ TEMPO: ${tempo}s
🤖 BOT: ${NomeBot}

🌐 API: node.tconect.xyz
`

//====================[ ENVIO ]====================\\

if (fotoBuffer) {

await snmi.sendMessage(
from,
{
image: fotoBuffer,
caption: resultado
},
{
quoted: info
}
)

} else {

await reply(resultado)

}

//====================[ LOG ]====================\\

const isGroup = from.endsWith('@g.us')

console.log(`
═══════════════════════════════
📌 CONSULTA REALIZADA
═══════════════════════════════
👤 Usuário: ${pushname}
📱 Número: ${sender.split('@')[0]}
📍 Local: ${isGroup ? 'GRUPO' : 'PV'}
💬 Comando: ${prefix}cpf
🔎 CPF: ${cpf}
⚡ Tempo: ${tempo}s
═══════════════════════════════
`)

} catch (e) {

console.log(`
❌ ERRO NO COMANDO CPF
`, e)

reply(
`╭━━━〔 ❌ ERRO NA CONSULTA 〕━━━⬣
┃
┃ Ocorreu um erro ao consultar.
┃ Tente novamente mais tarde.
┃
╰━━━━━━━━━━━━━━━━⬣`
)

}
}
break

case "menu":
case "consultas":
case "menubuscas":
{
try {
const menu = `
╔════════════════════╗
        ⚙️ DATAPRIME
╚════════════════════╝

${prefix}criador

╭━━━〔 🔎 CONSULTAS DISPONÍVEIS 〕━━━⬣

👤 CONSULTAS PESSOAIS
├ 📄 ${prefix}cpf
├ 👥 ${prefix}nome
├ 📞 ${prefix}telefone
├ 🏦 ${prefix}inss
╰━━━━━━━━━━━━━━━━━━⬣

🚘 CONSULTAS VEICULARES
├ 🚗 ${prefix}placa
╰━━━━━━━━━━━━━━━━━━⬣

🏠 CONSULTAS LOCALIZAÇÃO
├ 📮 ${prefix}cep
╰━━━━━━━━━━━━━━━━━━⬣

🏢 CONSULTAS EMPRESARIAIS
├ 🏢 ${prefix}cnpj
╰━━━━━━━━━━━━━━━━━━⬣

╭━━━〔 📚 EXEMPLOS 〕━━━⬣

📄 CPF:
${prefix}cpf 12180583745

👥 NOME:
${prefix}nome Pedro Henrique

📞 TELEFONE:
${prefix}telefone 11999999999

🏦 INSS:
${prefix}inss 12345678900

🚗 PLACA:
${prefix}placa ABC1234

📮 CEP:
${prefix}cep 01001000

🏢 CNPJ:
${prefix}cnpj 12345678000199

╰━━━━━━━━━━━━━━━━━━⬣

╭━━━〔 👤 INFORMAÇÕES 〕━━━⬣
├ • Usuário: ${pushname}
├ • Prefixo: ${prefix}
├ • Data: ${new Date().toLocaleDateString('pt-BR')}
├ • Hora: ${new Date().toLocaleTimeString('pt-BR')}
╰━━━━━━━━━━━━━━━━━━⬣

quer ter um bot próprio de consulta ou quiser comprar apis é só entrar em contato da ${prefix}criador e me chame 

restapis: http://node.tconect.xyz:1116/

╔════════════════════╗
      ⚡ CONSULTAS ONLINE
╚════════════════════╝
`
await snmi.sendMessage(from, {
image: { url: 'https://i.postimg.cc/MTY7Rn29/Picsart-26-05-11-11-46-33-776.jpg' },
caption: menu
}, { quoted: info })
} catch (e) {
console.log("ERRO MENU:", e)
reply(
`╭━━━〔 ❌ ERRO 〕━━━⬣

⚠️ Não foi possível abrir o menu.

🛠️ Tente novamente mais tarde.

╰━━━━━━━━━━━━━━━━━━⬣`
)

}
}
break

case "criador":
case "owner":
case "dono":
{
try {
const texto = `
╔════════════════════╗
        👑 CRIADOR
╚════════════════════╝

╭━━━〔 👤 INFORMAÇÕES 〕━━━⬣
├ • Criador: SP Coringa
├ • Número: +55 13 97422-0252
├ • WhatsApp:
├ • wa.me/5513974220252
╰━━━━━━━━━━━━━━━━━━⬣

╭━━━〔 📢 AVISO 〕━━━⬣

🤖 Este bot de consultas é totalmente gratuito para uso.

📡 Caso queira adquirir:

• APIs próprias
• Base de bot de consulta
• Sistema completo
• Integrações
• Hospedagem
• Painel de consultas
• Comandos personalizados

📲 Entre em contato diretamente no número acima.

╰━━━━━━━━━━━━━━━━━━⬣

╭━━━〔 ⚡ SUPORTE 〕━━━⬣
├ • Atendimento rápido
├ • APIs premium
├ • Bases atualizadas
├ • Suporte completo
╰━━━━━━━━━━━━━━━━━━⬣
`

await snmi.sendMessage(from, {
contact: {
displayName: "SP Coringa",
vcard: `BEGIN:VCARD
VERSION:3.0
FN:SP Coringa
TEL;type=CELL;type=VOICE;waid=5513974220252:+55 13 97422-0252
END:VCARD`
}
}, { quoted: info })

await snmi.sendMessage(from, {
image: { url: 'https://i.postimg.cc/MTY7Rn29/Picsart-26-05-11-11-46-33-776.jpg' },
caption: texto
}, { quoted: info })

} catch (e) {

console.log("ERRO CRIADOR:", e)

reply(
`╭━━━〔 ❌ ERRO 〕━━━⬣

⚠️ Não foi possível carregar os dados do criador.

🛠️ Tente novamente mais tarde.

╰━━━━━━━━━━━━━━━━━━⬣`
)

}
}
break


//=================[ PING ]=================//

case "ping":
{
reply("🏓 Pong!")
}
break

default:
await reply(`Comando "${command}" não existe!`)
break

}
}
})
}

main()