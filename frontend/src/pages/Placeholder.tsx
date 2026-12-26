import { Link } from 'react-router-dom'
import { Construction } from 'lucide-react'

export default function Placeholder({ title }: { title: string }) {
  return (
    <div className="placeholder">
      <Construction size={40} />
      <h1>{title}</h1>
      <p>This screen is part of the foundation. Its full experience lands in a later phase.</p>
      <Link to="/" className="btn btn--primary">Back to home</Link>
    </div>
  )
}
