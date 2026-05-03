import { registerAs } from "@nestjs/config";

export default registerAs('jwt', () => ({
  secret: process.env.JET_SECRET,
  expiresIn: 604800,
}));
