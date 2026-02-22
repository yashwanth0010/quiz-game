import offlineQuestions from '@/assets/questions.json'

const randomArray = (arr) => [...arr].sort(() => 0.5 - Math.random())

// Fetch OAuth token
async function getOAuthToken () {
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
		throw new Error('OAuth token endpoint returned empty response')
	}

	const data = JSON.parse(text)
	console.log('OAuth token received:', data)
	return data
}

// Fetch questions from API using token
async function getQuestionsFromAPI (token) {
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
		const error = new Error(errorData.message || 'Failed to fetch questions')
		error.statusCode = response.status
		throw error
	}

	const text = await response.text()
	if (!text) {
		console.log('API returned empty response')
		return []
	}

	const data = JSON.parse(text)
	console.log('API response:', data)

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
}

// Helper to get offline questions
function getOfflineQuestionsHelper (messyTopics) {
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

// Main function to fetch questions
async function fetchQuestions (topics, qNumber) {
	const randomTopics = randomArray(topics)
	const messyTopics = []
	for (let i = 0; i < qNumber; i++) {
		messyTopics.push(randomTopics[i % topics.length])
	}

	try {
		const tokenData = await getOAuthToken()
		const apiQuestions = await getQuestionsFromAPI(tokenData.accessToken)

		// Add topic property to API questions
		const processedApiQuestions = apiQuestions.map((question, index) => ({
			...question,
			topic: messyTopics[index % messyTopics.length],
			answers: randomArray(question.answers),
			userAnswer: undefined,
			ia: true
		}))

		return randomArray([
			...processedApiQuestions,
			...getOfflineQuestionsHelper(messyTopics).slice(
				processedApiQuestions.length
			)
		])
	} catch (err) {
		console.log('API fetch failed, using offline questions:', err)
		return randomArray(getOfflineQuestionsHelper(messyTopics))
	}
}

export const useQuestionsStore = (set, get) => ({
	questions: [],
	loading: false,
	loadingInfinity: false,
	error: [false, ''],
	currentQuestion: 1,
	score: 1,
	win: undefined,
	getQuestions: (topics, number, infinity) => {
		infinity ? set({ loadingInfinity: true }) : set({ loading: true })
		fetchQuestions(topics, number)
			.then((data) => set({ questions: data }))
			.catch((err) => set({ error: [true, err] }))
			.finally(() =>
				infinity ? set({ loadingInfinity: false }) : set({ loading: false })
			)
	},
	setCurrentQuestion: (number) => set({ currentQuestion: number }),
	setUserAnswer: (question, answer) => {
		if (get().queries.infinitymode) return
		set((state) => {
			const questions = [...state.questions]
			questions[question].userAnswer = answer
			return { questions }
		})
	},
	cleanQuestions: () =>
		set({ questions: [], score: 1, currentQuestion: 1, win: undefined }),
	setScore: (score) => set({ score }),
	setWin: (win) => set({ win })
})
