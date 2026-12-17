import { randomBytes } from "node:crypto";

const generateToken = () => {
  return randomBytes(32).toString("hex");
};

export default generateToken;
