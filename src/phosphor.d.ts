declare module "virtual:phosphor-icons" {
  type Registry = typeof import("../scripts/phosphor-icons.mjs").icons;
  const icons: {
    [Name in keyof Registry]: Record<Registry[Name][number], string>;
  };
  export default icons;
}
