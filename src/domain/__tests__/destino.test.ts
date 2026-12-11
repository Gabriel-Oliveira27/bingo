import { describe, expect, it } from 'vitest';
import { destinoSeguro } from '@/domain/destino';

describe('destinoSeguro', () => {
  it('aceita caminhos do próprio site', () => {
    expect(destinoSeguro('/eventos/ti-1234/sorteio')).toBe('/eventos/ti-1234/sorteio');
    expect(destinoSeguro('/?x=1#y')).toBe('/?x=1#y');
  });
  it('recusa outros sites e truques do navegador', () => {
    for (const v of ['//mal.example', '/\\mal.example/x', '/\t/mal.example', '/\n/mal.example', 'https://mal.example', 'mal', '', undefined, 3])
      expect(destinoSeguro(v)).toBe('/');
  });
});
