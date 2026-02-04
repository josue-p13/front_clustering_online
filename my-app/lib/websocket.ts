// Cliente WebSocket para recibir resultados en tiempo real
import { io, Socket } from "socket.io-client";
import { ClusteringResult } from "./types";

export class ClusteringWebSocket {
  private socket: Socket | null = null;
  private url: string;
  private disabled: boolean = true; // WebSocket deshabilitado - usar polling con getClusteringStatus

  constructor(url: string = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:8000") {
    this.url = url;
  }

  connect(): void {
    if (this.disabled) {
      console.log("⚠️ WebSocket deshabilitado - Solo modo S3");
      return;
    }
    
    if (this.socket?.connected) return;

    this.socket = io(this.url, {
      transports: ["websocket"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    this.socket.on("connect", () => {
      console.log("✅ WebSocket conectado");
    });

    this.socket.on("disconnect", () => {
      console.log("❌ WebSocket desconectado");
    });

    this.socket.on("error", (error) => {
      console.error("⚠️ Error en WebSocket:", error);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  onClusteringResult(callback: (result: ClusteringResult) => void): void {
    if (this.disabled || !this.socket) return;
    
    this.socket.on("clustering_result", (data: ClusteringResult) => {
      callback(data);
    });
  }

  onProcessingComplete(callback: () => void): void {
    if (this.disabled || !this.socket) return;
    
    this.socket.on("processing_complete", () => {
      callback();
    });
  }

  onProcessingError(callback: (error: string) => void): void {
    if (this.disabled || !this.socket) return;
    
    this.socket.on("processing_error", (error: string) => {
      callback(error);
    });
  }

  removeAllListeners(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}
