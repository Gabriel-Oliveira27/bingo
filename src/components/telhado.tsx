/** O telhado da Casa cheia, com as telhas e a placa da loja. Vai em cima das paredes brancas, no tabuleiro e na capa. */
export function Telhado() {
  return (
    <svg className="casa-telhado" viewBox="0 0 200 46" aria-hidden>
      <path d="M146 30V6h17v31z" fill="#b0040e" />
      <path d="M143.5 2.5h22a1.5 1.5 0 0 1 1.5 1.5v3.5h-25V4a1.5 1.5 0 0 1 1.5-1.5z" fill="#fff" />
      <path d="M2 46 100 4l98 42z" fill="#e30613" />
      {/* As fiadas de telhas acompanham a inclinação e somem embaixo do beiral. */}
      <path
        d="M78 15.5q5.5 4.5 11 0 5.5 4.5 11 0 5.5 4.5 11 0 5.5 4.5 11 0M56 25q5.5 4.5 11 0 5.5 4.5 11 0M122 25q5.5 4.5 11 0 5.5 4.5 11 0M34 34.5q5.5 4.5 11 0 5.5 4.5 11 0 5.5 4.5 11 0 5.5 4.5 11 0M122 34.5q5.5 4.5 11 0 5.5 4.5 11 0 5.5 4.5 11 0 5.5 4.5 11 0"
        fill="none"
        stroke="#b0040e"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <rect x="82" y="19.500" width="36" height="21" rx="4" fill="#fff" />
      <image href="/brand/zenir-simbolo.png" x="85" y="21.500" width="30" height="17" />
      <path d="M0 44.5 98.5 1.8a4 4 0 0 1 3 0L200 44.5" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
