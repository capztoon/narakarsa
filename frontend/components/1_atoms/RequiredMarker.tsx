export function RequiredMarker() {
  return (
    <>
      <span aria-hidden="true" className="ml-1 text-danger">
        *
      </span>
      <span className="sr-only"> wajib</span>
    </>
  );
}
