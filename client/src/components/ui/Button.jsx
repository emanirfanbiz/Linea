import { forwardRef } from 'react';

// Variants follow prototype page 1:
//   primary  black, red fill sweep on hover   (ADD TO BAG)
//   signal   red, crimson sweep on hover      (CHECKOUT)
//   outline  white with black border          (SHOP NOW, SUBSCRIBE)
//   light    white, for dark backgrounds      (SHOP THE COLLECTION)
const base =
  'relative inline-flex select-none items-center justify-center overflow-hidden rounded-full border text-[12px] font-semibold uppercase leading-none tracking-[0.14em] transition-colors duration-500 ease-linea disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

const sweep =
  'before:absolute before:inset-0 before:origin-left before:scale-x-0 before:transition-transform before:duration-500 before:ease-linea hover:before:scale-x-100 focus-visible:before:scale-x-100 disabled:before:hidden';

const variants = {
  primary: 'border-black bg-black text-white before:bg-signal',
  signal: 'border-signal bg-signal text-white before:bg-crimson',
  outline: 'border-black bg-white text-black before:bg-black hover:text-white focus-visible:text-white',
  light: 'border-white bg-white text-black before:bg-signal hover:text-white focus-visible:text-white',
};

const sizes = {
  sm: 'h-10 px-6',
  md: 'h-12 px-9',
  lg: 'h-14 px-11',
};

// `as` lets a button render as a router <Link> or a plain <a>:
//   <Button as={Link} to="/shop" variant="outline">Shop now</Button>
const Button = forwardRef(function Button(
  { as: Tag = 'button', variant = 'primary', size = 'md', className = '', type, children, ...rest },
  ref
) {
  const extra = Tag === 'button' ? { type: type ?? 'button' } : {};
  return (
    <Tag
      ref={ref}
      className={`${base} ${sweep} ${variants[variant] ?? variants.primary} ${sizes[size] ?? sizes.md} ${className}`}
      {...extra}
      {...rest}
    >
      <span className="relative z-10">{children}</span>
    </Tag>
  );
});

export default Button;
