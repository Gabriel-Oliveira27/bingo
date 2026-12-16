import { redirect } from 'next/navigation';

/** A lista dos jogos é a página inicial. Este endereço continua valendo para quem o guardou. */
export default function PaginaJogos() {
  redirect('/');
}
