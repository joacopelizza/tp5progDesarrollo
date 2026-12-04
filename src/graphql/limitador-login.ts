interface VentanaIntentos {
  inicio: number;
  cantidad: number;
}

export class LimitadorLogin {
  private readonly intentos = new Map<string, VentanaIntentos>();

  constructor(
    private readonly maximo: number,
    private readonly ventanaMs: number,
  ) {}

  registrar(clave: string, ahora = Date.now()): boolean {
    for (const [otraClave, ventana] of this.intentos) {
      if (ahora - ventana.inicio >= this.ventanaMs) this.intentos.delete(otraClave);
    }
    const existente = this.intentos.get(clave);
    if (!existente || ahora - existente.inicio >= this.ventanaMs) {
      this.intentos.set(clave, { inicio: ahora, cantidad: 1 });
      return true;
    }
    if (existente.cantidad >= this.maximo) return false;
    existente.cantidad += 1;
    return true;
  }
}

export const limitadorLogin = new LimitadorLogin(5, 15 * 60 * 1000);
