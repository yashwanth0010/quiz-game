import { useQuery } from '@tanstack/react-query'

export default function useQuestionsOAuth () {
	return useQuery({
		queryKey: ['oauth-questions'],
		queryFn: async () => {
			const response = await fetch('http://localhost:5213/oauth/token', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					ClientId: 'client2',
					ClientSecret: 'secret2'
				})
			})

			if (!response.ok) {
				const text = await response.text()
				const errorData = text ? JSON.parse(text) : {}
				const error = new Error(errorData.message || 'Failed to authenticate')
				error.statusCode = response.status
				throw error
			}

			const text = await response.text()
			if (!text) {
				throw new Error('OAuth endpoint returned empty response')
			}

			return JSON.parse(text)
		}
	})
}
