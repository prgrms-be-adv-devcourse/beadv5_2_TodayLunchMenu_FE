export default function PageHeader({ title, action }) {
  return (
    <div className="mb-6 flex items-center justify-between gap-4">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight md:text-[26px]">{title}</h1>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}