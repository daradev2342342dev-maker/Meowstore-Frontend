const icons = new Map([
  ['roblox-gift-card', 'roblox-package'],
  ['roblox-send', 'roblox-package'],
  ['mobile-legends', 'diamond-package'],
  ['mobile-legends-sgmy', 'diamond-package'],
  ['mobile-legends-ph', 'diamond-package'],
  ['free-fire', 'diamond-package'],
  ['magic-chess', 'diamond-package'],
  ['honor-of-kings', 'honor-of-kings-package'],
]);

export default function PackageIcon({ slug }) {
  const icon = icons.get(slug);
  if (!icon) return null;
  return (
    <img
      src={`/images/${icon}.svg`}
      alt=""
      className={`inline-block mr-2 align-middle object-contain ${icon === 'roblox-package' ? 'w-6 h-6' : 'w-8 h-8'}`}
    />
  );
}
