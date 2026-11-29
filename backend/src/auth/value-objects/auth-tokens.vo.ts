/**
 * Value Object: Encapsulates the token bundle returned after auth.
 *
 * OOP Pillars:
 *  - Encapsulation: Fields are readonly; the VO is immutable after construction.
 *  - Abstraction  : Callers receive AuthTokensVO; they never build raw objects.
 */
export class AuthTokensVO {
  constructor(
    public readonly accessToken: string,
    public readonly refreshToken: string,
    public readonly expiresIn: number,
  ) {}

  toJSON() {
    return {
      accessToken:  this.accessToken,
      refreshToken: this.refreshToken,
      expiresIn:    this.expiresIn,
    };
  }
}
