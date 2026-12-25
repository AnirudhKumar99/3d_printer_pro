import charactersSpriteRaw from '../assets/sprites/charactersSprite.svg?raw';

/**
 * Mounts the shared SVG character symbol sprite sheet once at the app root
 * using Vite's `?raw` bundle import (no root-absolute `/assets/...` requests,
 * safe with `base: './'` on itch.io). Strictly `pointer-events-none` and hidden.
 */
export function SpriteDefs() {
  return (
    <div
      className="pointer-events-none fixed w-0 h-0 overflow-hidden opacity-0"
      aria-hidden="true"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: charactersSpriteRaw }}
    />
  );
}
