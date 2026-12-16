export function disableWebGL() {
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = new Proxy(getContext, {
    apply(target, canvas: HTMLCanvasElement, args: Parameters<typeof getContext>) {
      return args[0].startsWith('webgl') ? null : Reflect.apply(target, canvas, args);
    },
  });
}
