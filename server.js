const express = require('express');
const soap = require('soap');
const crypto = require('crypto');

const cors = require('cors');

const app = express();
const port = 3000;

// Middleware para processar JSON no body das requisições
app.use(express.json());

// Se o seu frontend estiver em outra porta/domínio, você precisará de CORS
// const cors = require('cors');
// app.use(cors());

app.use(cors());

// URL do WSDL da sua API SOAP
// const wsdlUrl = 'URL_DO_WSDL_DA_SUA_API_AQUI';
const wsdlUrl = 'http://localhost:8001/socService?wsdl';

// Credenciais de segurança
const username = 'U228433';
const password = 'SUA_CHAVE_DE_ACESSO_AQUI'; // 95f47deeb271875d82f1f681dab1176fe8399e61
const chaveAcesso = '95f47deeb271875d82f1f681dab1176fe8399e61';
const codigoEmpresaPrincipal = '235164';
const codigoResponsavel = '12680';
const codigoUsuario = '12680';

// Função para gerar o cabeçalho WS-Security
function generateWSSecurityHeader() {
    // timestamp
    const created = new Date().toISOString();
    const expires = new Date(Date.now() + 60000).toISOString(); // 1 minuto de validade

    // nonce (valor randômico)
    const nonce = crypto.randomBytes(16).toString('base64');
    
    // password digest
    const hash = crypto.createHash('sha1');
    hash.update(Buffer.from(nonce + created + password, 'utf8'));
    const passwordDigest = hash.digest('base64');

    // Estrutura do header de segurança
    const securityHeader = `<wsse:Security xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd" xmlns:wsu="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd">
        <wsu:Timestamp wsu:Id="TS-${Date.now()}">
            <wsu:Created>${created}</wsu:Created>
            <wsu:Expires>${expires}</wsu:Expires>
        </wsu:Timestamp>
        <wsse:UsernameToken wsu:Id="UsernameToken-${Date.now()}">
            <wsse:Username>${username}</wsse:Username>
            <wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordDigest">${passwordDigest}</wsse:Password>
            <wsse:Nonce EncodingType="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-soap-message-security-1.0#Base64Binary">${nonce}</wsse:Nonce>
            <wsu:Created>${created}</wsu:Created>
        </wsse:UsernameToken>
    </wsse:Security>`;

    return securityHeader;
}

// Rota para a sua aplicação Vue.js chamar
app.post('/api/consultar-unidade', (req, res) => {
    // Extrai os dados do body da requisição do Vue.js
    const { codigoUnidade, codigoEmpresa } = req.body;

    // Cria o cliente SOAP a partir do WSDL
    soap.createClient(wsdlUrl, (err, client) => {
        if (err) {
            console.error('Erro ao criar o cliente SOAP:', err);
            return res.status(500).json({ error: 'Erro de comunicação com a API.' });
        }

        // Adiciona o cabeçalho WS-Security
        const securityHeader = generateWSSecurityHeader();
        client.addSoapHeader(securityHeader);

        // Parâmetros da requisição SOAP
        const args = {
            unidade: {
                codigo: codigoUnidade,
                codigoEmpresa: codigoEmpresa,
                identificacaoWsVo: {
                    chaveAcesso: chaveAcesso,
                    codigoEmpresaPrincipal: codigoEmpresaPrincipal,
                    codigoResponsavel: codigoResponsavel,
                    codigoUsuario: codigoUsuario,
                },
                tipoBusca: 'CODIGO',
            },
        };

        console.log(client)

        // Chama o método `consultarUnidade` da API
        client.consultarUnidade(args, (err, result) => {
            if (err) {
                console.error('Erro na requisição SOAP:', err);
                return res.status(500).json({ error: 'Erro na requisição à API externa.' });
            }

            // A resposta da API SOAP está no objeto `result`.
            // Você pode processar e retornar o que for necessário para o Vue.js.
            res.json(result);
        });
    });
});

app.listen(port, () => {
    console.log(`Servidor Node.js rodando na porta ${port}`);
});