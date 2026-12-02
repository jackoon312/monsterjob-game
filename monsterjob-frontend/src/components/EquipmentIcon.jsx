// A code-drawn equipment icon (art-src/equipment/items.js, 16x16, shown at
// 32px). Uses the item's `icon` path from the database; databases seeded
// before icons existed have no `icon`, so it falls back to the same path
// built from the item's name, and hides itself if there is no image.
const slug = (name) =>
  String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const EquipmentIcon = ({ item, size = 32 }) => {
  if (!item) return null;
  const path = item.icon || `/assets/icons/equipment/${slug(item.name)}.png`;
  return (
    <img
      className="equipment-icon"
      src={`${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      onError={(e) => {
        e.currentTarget.style.display = 'none';
      }}
    />
  );
};

export default EquipmentIcon;
