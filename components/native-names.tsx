type NamedInThreeLanguages = { nameEn: string; nameSi: string; nameTa: string };

/** "Kandy / මහනුවර / கண்டி" — helps native-script searches match the page. */
export function NativeNames({
  item,
  className,
}: {
  item: NamedInThreeLanguages;
  className?: string;
}) {
  return (
    <span className={className}>
      <span lang="si">{item.nameSi}</span>
      <span aria-hidden> / </span>
      <span lang="ta">{item.nameTa}</span>
    </span>
  );
}
