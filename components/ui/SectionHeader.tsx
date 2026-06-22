type SectionHeaderProps = {
  eyebrow?: string;
  title: string;
  titleId?: string;
};

export function SectionHeader({ eyebrow, title, titleId }: SectionHeaderProps) {
  return (
    <div className="sectionHeader">
      {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
      <h2 id={titleId}>{title}</h2>
    </div>
  );
}
