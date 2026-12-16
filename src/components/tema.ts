/**
 * O clima do site vai no <html data-tema> (src/app/layout.tsx), e quase tudo muda só no CSS: `.so-natal` aparece só no
 * Natal. Isto é para o que o CSS não alcança, como os sons.
 */
export const climaDeNatal = () => typeof document !== 'undefined' && document.documentElement.dataset.tema === 'natal';
