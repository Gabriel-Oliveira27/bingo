import { NextResponse, type NextRequest } from 'next/server';

/**
 * Porteiro: tudo exige sessão, menos a tela de entrada, a área dos jogadores (/jogar), que entram pelo QR code, as salas
 * ao vivo (/sala), em que se entra pelo convite, o convite que dá um usuário (/invite), e os jogos: a página de cada um
 * confere se ele está aberto a convidados (src/app/jogos/pagina-jogo.tsx).
 * Aqui só se confere se há cookie; a validade da sessão é conferida no servidor (src/server/sessao.ts).
 */
const PUBLICOS = [
  /^\/entrar$/,
  /^\/convidado$/,
  /^\/jogos\/[a-z-]+$/,
  /^\/jogar\//,
  /^\/sala\/[^/]+$/,
  /^\/invite\/[^/]+$/,
  /^\/api\/jogar\//,
  /^\/api\/salas(\/[^/]+)?$/,
  /^\/api\/entrar$/,
  /^\/api\/convites\/[^/]+$/,
];

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // Pedidos que mudam algo só valem vindos deste próprio site (o SameSite=Lax do cookie sozinho não cobre outra porta
  // do mesmo notebook nem navegadores antigos).
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const origem = req.headers.get('origin');
    const host = req.headers.get('host');
    const deFora = req.headers.get('sec-fetch-site') === 'cross-site' || (origem !== null && new URL(origem).host !== host);
    if (deFora) return NextResponse.json({ erro: 'Origem não permitida.' }, { status: 403 });
  }

  if (PUBLICOS.some((r) => r.test(pathname))) return NextResponse.next();
  if (req.cookies.has('bingo_sessao')) return NextResponse.next();

  if (pathname.startsWith('/api/'))
    return NextResponse.json({ erro: 'Entre com seu usuário para continuar.' }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = '/entrar';
  url.search = pathname === '/' ? '' : `?volta=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!_next/|brand/|favicon.ico|icon|apple-icon).*)'],
};
