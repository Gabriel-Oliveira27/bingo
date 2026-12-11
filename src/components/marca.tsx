import Image from 'next/image';
import Link from 'next/link';

/**
 * Logo da Zenir. A logo tem fundo transparente com símbolo vermelho e texto azul, então sobre o vermelho ela vai num
 * selo branco (`selo`).
 */
export function Marca({ altura = 32, link = true, selo = false }: { altura?: number; link?: boolean; selo?: boolean }) {
  const img = (
    <Image
      src="/brand/zenir-horizontal.png"
      alt="Zenir Móveis e Eletros"
      width={Math.round(altura * (454 / 113))}
      height={altura}
      priority
      style={{ height: altura, width: 'auto' }}
    />
  );
  const conteudo = selo ? <span className="inline-flex w-fit self-start rounded-xl bg-white px-3 py-1.5">{img}</span> : img;
  return link ? (
    <Link href="/" aria-label="Voltar para o início" className="inline-flex">
      {conteudo}
    </Link>
  ) : (
    conteudo
  );
}
