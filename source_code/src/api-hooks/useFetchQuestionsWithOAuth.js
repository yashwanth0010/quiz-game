import { useEffect, useState } from 'react'
import useQuestionsOAuth from './questionsOAuth'
import useQuestionsAnswers from './questions-api'
import offlineQuestions from '@/assets/questions.json'

const randomArray = (arr) => [...arr].sort(() => 0.5 - Math.random())

export default function useFetchQuestionsWithOAuth (
	topics,
	qNumber,
	shouldFetch
) {
	const {
		data: tokenData,
		isLoading: tokenLoading,
		isError: tokenError
	} = useQuestionsOAuth()
	const {
		data: apiQuestions = [],
		isLoading: questionsLoading,
		isError: questionsError
	} = useQuestionsAnswers(tokenData?.accessToken)
	const [questions, setQuestions] = useState([])
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState(null)

	useEffect(() => {
		if (!shouldFetch) return

		// Process topics first
		const randomTopics = randomArray(topics)
		const messyTopics = []
		for (let i = 0; i < qNumber; i++) {
			messyTopics.push(randomTopics[i % topics.length])
		}

		function getOfflineQuestions () {
			const questionsPerTopic = {}
			messyTopics.forEach((topic) => {
				questionsPerTopic[topic] = (questionsPerTopic[topic] || 0) + 1
			})

			const questions = []
			Object.keys(questionsPerTopic).forEach((topic) => {
				const topicQuestions = offlineQuestions[topic] || []
				randomArray(topicQuestions)
					.slice(0, questionsPerTopic[topic])
					.forEach((question) => {
						questions.push({
							...question,
							topic,
							answers: randomArray(question.answers),
							userAnswer: undefined,
							ia: false
						})
					})
			})

			return questions
		}

		if (tokenLoading || questionsLoading) {
			setLoading(true)
		} else if (tokenError || questionsError) {
			setError('Failed to fetch questions from API')
			setLoading(false)
		} else if (
			Array.isArray(apiQuestions) &&
      apiQuestions.length > 0 &&
      tokenData
		) {
			// Add topic property to API questions
			const processedApiQuestions = apiQuestions.map((question, index) => ({
				...question,
				topic: messyTopics[index % messyTopics.length],
				answers: randomArray(question.answers),
				userAnswer: undefined,
				ia: true
			}))

			const processedQuestions = randomArray([
				...processedApiQuestions,
				...getOfflineQuestions().slice(processedApiQuestions.length)
			])

			setQuestions(processedQuestions)
			setLoading(false)
		} else if (!tokenLoading && !questionsLoading && tokenData) {
			// If no API questions but we have token, use offline questions
			setQuestions(randomArray(getOfflineQuestions()))
			setLoading(false)
		}
	}, [
		tokenLoading,
		questionsLoading,
		apiQuestions,
		tokenData,
		tokenError,
		questionsError,
		shouldFetch,
		JSON.stringify(topics),
		qNumber
	])

	return { questions, loading, error }
}
