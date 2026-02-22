import { useQuery } from '@tanstack/react-query'

export default function useQuestionsAnswers (token) {
	return useQuery({
		queryKey: ['questions-answers', token],
		queryFn: async () => {
			const response = await fetch('http://localhost:5213/questions', {
				method: 'GET',
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${token}`
				}
			})

			if (!response.ok) {
				const text = await response.text()
				const errorData = text ? JSON.parse(text) : {}
				const error = new Error(
					errorData.message || 'Failed to fetch questions'
				)
				error.statusCode = response.status
				throw error
			}

			const text = await response.text()
			if (!text) {
				console.log('Empty response from questions API')
				return []
			}

			const data = JSON.parse(text)
			console.log('useQuestionsAnswers API response:', data)

			// Handle case where API returns object with questions property
			if (Array.isArray(data)) {
				return data
			} else if (data.questions && Array.isArray(data.questions)) {
				return data.questions
			} else if (data.data && Array.isArray(data.data)) {
				return data.data
			} else if (typeof data === 'object' && data !== null) {
				// Handle case where API returns object with category keys (e.g., {Math: [...], History: [...]})
				const allQuestions = []
				Object.values(data).forEach((categoryQuestions) => {
					if (Array.isArray(categoryQuestions)) {
						allQuestions.push(...categoryQuestions)
					}
				})
				if (allQuestions.length > 0) {
					console.log('Extracted questions from categories:', allQuestions)
					return allQuestions
				}
			}

			console.warn('Unexpected API response format:', data)
			return []
		},
		enabled: !!token
	})
}
