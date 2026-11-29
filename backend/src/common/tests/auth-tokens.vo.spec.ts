import { AuthTokensVO } from '../value-objects/auth-tokens.vo';

describe('AuthTokensVO', () => {
  it('should create an immutable token bundle', () => {
    const vo = new AuthTokensVO('access_token', 'refresh_token', 900);
    expect(vo.accessToken).toBe('access_token');
    expect(vo.refreshToken).toBe('refresh_token');
    expect(vo.expiresIn).toBe(900);
  });

  it('should serialise to plain object via toJSON()', () => {
    const vo = new AuthTokensVO('acc', 'ref', 900);
    const json = vo.toJSON();
    expect(json).toEqual({ accessToken: 'acc', refreshToken: 'ref', expiresIn: 900 });
  });
});
