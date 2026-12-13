export function ChandhamamaLogo({
  className = 'w-10 h-10 sm:w-11 sm:h-11',
}: {
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full overflow-hidden bg-[#FFFDF9] border-[1.5px] border-[#B86B35] dark:border-[#D4844A] shadow-sm ${className}`}
    >
      <img
        src="/assets/aistudio/image_d336f6e9.png"
        alt="Chandhamama Sarees & Dresses"
        className="w-full h-full object-cover"
      />
    </span>
  );
}
