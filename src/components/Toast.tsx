export function Toast({ text }: { text: string }) {
  return <div role="status" className="toast fixed bottom-6 left-1/2 z-[80] w-max max-w-[92vw] -translate-x-1/2 rounded-full border border-line bg-panel2 px-4 py-3 text-center text-[13px] shadow-[0_10px_30px_rgba(0,0,0,.4)]">{text}</div>
}
