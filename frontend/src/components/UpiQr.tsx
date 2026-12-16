import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

export default function UpiQr({ uri, size = 224 }: { uri: string; size?: number }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    setDataUrl(null)
    setError(false)
    if (!uri) {
      setError(true)
      return
    }
    QRCode.toDataURL(uri, { width: size, margin: 2 }, (err, url) => {
      if (!active) return
      if (err || !url) {
        setError(true)
        return
      }
      setDataUrl(url)
    })
    return () => {
      active = false
    }
  }, [uri, size])

  if (error) {
    return (
      <div className="upi-qr upi-qr--error">
        <span>QR unavailable</span>
      </div>
    )
  }

  if (!dataUrl) {
    return <div className="upi-qr upi-qr--loading" style={{ width: size, height: size }} />
  }

  return <img className="upi-qr" src={dataUrl} alt="Scan to pay via UPI" width={size} height={size} />
}
