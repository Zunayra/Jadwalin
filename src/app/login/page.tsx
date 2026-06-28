import { login } from './actions'

export default function LoginPage({
  searchParams,
}: {
  searchParams: { message: string }
}) {
  return (
    <div className="flex-1 flex flex-col w-full px-8 sm:max-w-md justify-center gap-2 mt-20 mx-auto">
      <div className="text-center mb-8">
        <h1 className="font-black text-3xl text-slate-800 tracking-tight">Jadwal<span className="text-blue-600">in</span></h1>
        <p className="text-sm text-slate-500 mt-2">Sign in to your account</p>
      </div>

      <form className="animate-in flex-1 flex flex-col w-full justify-center gap-4 text-slate-800">
        <div className="flex flex-col gap-1">
          <label className="text-md" htmlFor="email">
            Email
          </label>
          <input
            className="rounded-md px-4 py-2 bg-inherit border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#F4A21C]"
            name="email"
            placeholder="you@unpad.ac.id"
            required
          />
        </div>
        
        <div className="flex flex-col gap-1">
          <label className="text-md" htmlFor="password">
            Password
          </label>
          <input
            className="rounded-md px-4 py-2 bg-inherit border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#F4A21C]"
            type="password"
            name="password"
            placeholder="••••••••"
            required
          />
        </div>

        <button
          formAction={login}
          className="bg-[#1E3A8A] hover:bg-blue-800 text-white rounded-md px-4 py-2 text-slate-100 mb-2 transition-colors shadow-md"
        >
          Sign In
        </button>
        
        {searchParams?.message && (
          <p className="mt-4 p-4 bg-red-100 text-red-600 text-center rounded-md text-sm">
            {searchParams.message}
          </p>
        )}
      </form>
    </div>
  )
}
