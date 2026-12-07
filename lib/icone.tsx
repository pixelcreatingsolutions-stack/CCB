import { ImageResponse } from "next/og";

export function gerarIcone(tamanho: number) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#1f5fbf",
          color: "#ffffff",
          fontSize: tamanho * 0.55,
          fontWeight: 700,
          fontFamily: "sans-serif",
        }}
      >
        P
      </div>
    ),
    { width: tamanho, height: tamanho },
  );
}
