/** Usage: npm run admin:hash-password -- "your password"  → paste the output into .env.local */
import { Secret } from "otpauth";
import { hashPassword } from "../src/server/auth/password";

const password = process.argv[2];
if (!password || password.length < 10) {
  console.error('Usage: npm run admin:hash-password -- "a password of at least 10 characters"');
  process.exit(1);
}

hashPassword(password).then((hash) => {
  console.log(`ADMIN_PASSWORD_HASH='${hash}'`);
  console.log("# Optional two-factor secret; add it to an authenticator app:");
  console.log(`ADMIN_TOTP_SECRET=${new Secret({ size: 20 }).base32}`);
});
