import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...args) => {
  return twMerge(clsx(args));
};

export const findSocket = (data, socketId) => {
  return data.find((s) => s.id === socketId);
};
