import { imageUrlSchema } from './menu.schemas.js';

describe('imageUrlSchema', () => {
  it.each([
    'https://images.example.com/pho.jpg',
    'http://cdn.example.com/a.png',
    '/images/menu/pho-bo.jpg',
  ])('accepts %s', (value) => {
    expect(imageUrlSchema.safeParse(value).success).toBe(true);
  });

  it.each([
    'javascript:alert(1)',
    'data:image/png;base64,AAAA',
    '//evil.example/x.jpg',
    'images/menu/pho.jpg',
    '/images/../<script>.jpg',
  ])('rejects %s', (value) => {
    expect(imageUrlSchema.safeParse(value).success).toBe(false);
  });
});
