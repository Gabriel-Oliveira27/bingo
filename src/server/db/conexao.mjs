// Como abrir o banco da internet. Serve ao site (index.ts), aos scripts (scripts/banco.mjs) e ao drizzle.config.ts.
//
// O Neon atende por HTTPS: o driver dele faz uma consulta por pedido, sem conexão aberta. Qualquer outro PostgreSQL, como o
// Supabase, vai pelo `pg`, sempre com TLS e com o certificado do servidor conferido. O do Supabase é assinado por uma
// autoridade própria, que fica aqui embaixo; os outros usam as do sistema.

/**
 * Raiz do Supabase ("Supabase Root 2021 CA", vale até abril de 2031). É pública: vem de
 * https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt
 */
export const CA_SUPABASE = `
-----BEGIN CERTIFICATE-----
MIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQEL
BQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l
dyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh
c2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1ow
azELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD
YXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2Ug
Um9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXW
QyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1Q
DmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2
GtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUi
cvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkXXRP3LqQL2ijJ6F4yMfh+Gyb4
O4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32Uclt
NaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjX
uXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUt
aUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VU
tVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2b
VW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6
jB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/Qx
Cea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2
CMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5P
o/bKiIz+Fq8=
-----END CERTIFICATE-----
`;

const LOCAIS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
const doSupabase = (host) => host.endsWith('.supabase.com') || host.endsWith('.supabase.co');

/** Se o endereço é do Neon, que tem o driver próprio por HTTPS. */
export function ehNeon(url) {
  return new URL(url).hostname.endsWith('.neon.tech');
}

/**
 * Opções do `pg` para um endereço postgresql://. Com `sessao`, o pooler do Supabase atende na porta 5432 (uma conexão
 * inteira para quem pediu) em vez da 6543 (que troca de conexão a cada transação): é o que muda tabelas.
 */
export function opcoesPg(url, { sessao = false } = {}) {
  const u = new URL(url);
  // O pg dá preferência ao que vem no endereço: um sslmode ali passaria por cima do `ssl` daqui.
  for (const chave of [...u.searchParams.keys()]) if (/^ssl|^channel_binding$/.test(chave)) u.searchParams.delete(chave);
  if (sessao && doSupabase(u.hostname) && u.port === '6543') u.port = '5432';
  const ssl = LOCAIS.has(u.hostname) ? false : doSupabase(u.hostname) ? { ca: CA_SUPABASE } : true;
  return { connectionString: u.href, ssl };
}
