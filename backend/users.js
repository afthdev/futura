/**
 * Configured Futura accounts.
 *
 * Passwords are stored strictly as salted scrypt hashes, never plaintext.
 * TODO(security): Rotate the initial password to a strong 12+ character passphrase
 * before exposing this deployment publicly:
 *
 *   cd backend
 *   npm run hash -- "your-strong-12-plus-char-password"
 *
 * Then copy the printed salt and hash into the matching user below.
 */
export const users = {
  alfaliene: {
    id: 'usr-alfaliene',
    salt: 'b96ce4915ff1260f41e5740fcdfb6298',
    hash: '82f4945224c71495abcfd89834d95d6024ce72aaf037a67883263a863ebb52b67bda4fd2d31698b2e0bb7b94507f56aa329b41e1fd61cd255499c351217b929b',
  },
};
