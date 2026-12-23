import Image from "next/image";

export function RealtorMark() {
  return (
    <Image
      src="/images/brand/realtor-mark-blue.png"
      alt="REALTOR®"
      width={600}
      height={600}
      className="h-auto w-14 shrink-0 sm:w-16"
    />
  );
}
