"use client";

import { useFormatter } from "next-intl";

export const FILE_ACCEPT = ".pdf,.doc,.docx,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";

/** 12423798 -> "11.8 MB" */
export function useFileSize() {
  const format = useFormatter();
  return (bytes) =>
    bytes >= 1048576
      ? `${format.number(bytes / 1048576, { maximumFractionDigits: 1 })} MB`
      : `${format.number(Math.max(0.1, bytes / 1024), { maximumFractionDigits: 1 })} KB`;
}
