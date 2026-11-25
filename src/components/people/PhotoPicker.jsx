import { useEffect, useRef, useState } from "react";
import { Camera, Upload, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";

async function toJpeg(src, max = 640) {
  const bmp = await createImageBitmap(src);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
}

export default function PhotoPicker({ previewUrl, onPick }) {
  const fileRef = useRef(null);
  const videoRef = useRef(null);
  const [camOn, setCamOn] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!camOn) return undefined;
    let stream;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user" } })
      .then((s) => {
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch(() => {
        setError("Não foi possível acessar a câmera. Envie uma foto JPG ou PNG.");
        setCamOn(false);
      });
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, [camOn]);

  const onFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!["image/jpeg", "image/png"].includes(f.type)) return setError("Use uma imagem JPG ou PNG.");
    setError("");
    onPick(await toJpeg(f));
  };

  const capture = async () => {
    const v = videoRef.current;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.9));
    setCamOn(false);
    onPick(await toJpeg(blob));
  };

  return (
    <div className="space-y-3">
      <div className="mx-auto h-44 w-44 overflow-hidden rounded-2xl border bg-muted grid place-items-center">
        {camOn ? (
          <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover -scale-x-100" />
        ) : previewUrl ? (
          <img src={previewUrl} alt="Prévia da foto" className="h-full w-full object-cover" />
        ) : (
          <UserRound className="h-12 w-12 text-muted-foreground" />
        )}
      </div>
      <div className="flex justify-center gap-2">
        {camOn ? (
          <Button type="button" onClick={capture}><Camera className="h-4 w-4 mr-2" />Capturar</Button>
        ) : (
          <>
            <Button type="button" variant="secondary" onClick={() => { setError(""); setCamOn(true); }}><Camera className="h-4 w-4 mr-2" />Câmera</Button>
            <Button type="button" variant="secondary" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4 mr-2" />Enviar</Button>
          </>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png" className="hidden" onChange={onFile} />
      <p className="text-center text-xs text-muted-foreground">Rosto único, de frente, bem iluminado e sem obstruções.</p>
      {error && <p className="text-center text-xs text-destructive">{error}</p>}
    </div>
  );
}