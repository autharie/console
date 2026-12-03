export function ScreenStub({ name }: { name: string }) {
  return (
    <div data-screen={name}>
      <h1 className='m-0 text-xl leading-7 font-medium'>{name}</h1>
      <p className='mt-1 text-[13px] text-muted-foreground'>This screen is not built yet.</p>
    </div>
  )
}
