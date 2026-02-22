import '@/styles/globals.css'
import { Rubik } from '@next/font/google'
import Head from 'next/head'
import NewGameForm from '@/components/Form/NewGameForm'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const rubik = Rubik({ subsets: ['latin'] })
const queryClient = new QueryClient()

export default function App ({ Component, pageProps }) {
	return (
		<QueryClientProvider client={queryClient}>
			<>
				<Head>
					<meta name="viewport" content="width=device-width, initial-scale=1" />
				</Head>
				<Component {...pageProps} />
				<NewGameForm />
				<style jsx global>{`
        html {
          font-family: ${rubik.style.fontFamily};
        }
      `}</style>
			</>
		</QueryClientProvider>
	)
}
