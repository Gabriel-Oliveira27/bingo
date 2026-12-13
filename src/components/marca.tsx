import Image from 'next/image';
import Link from 'next/link';

/** O símbolo da Zenir (a elipse vermelha com o Z). Vai direto sobre o azul, sem moldura. */
export function Marca({ altura = 24, link = true }: { altura?: number; link?: boolean }) {
  const img = (
    <Image
      src="/brand/zenir-simbolo.png"
      alt="Zenir"
      width={Math.round(altura * (241 / 137))}
      height={altura}
      priority
      style={{ height: altura, width: 'auto' }}
    />
  );
  return link ? (
    <Link href="/" aria-label="Zenir: voltar ao início" className="inline-flex flex-none">
      {img}
    </Link>
  ) : (
    img
  );
}
