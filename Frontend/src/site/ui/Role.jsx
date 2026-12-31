/** Role name beside a swatch of its line colour. */
export default function Role({ role }) {
  return <span className="role" style={{ "--c": role.color }}>{role.name}</span>;
}
