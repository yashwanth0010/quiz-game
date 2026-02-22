import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';

import JsxForm from './JsxForm';
import { IoCloseSharp } from 'react-icons/io5';
import playSound from '@/helpers/playSound';
import queryValidator from '@/helpers/gameConfig';
import categoriesJSON from '@/assets/categories.json';
import { useBoundStore } from '@/store/useBoundStore';
import useFetchQuestionsWithOAuth from '@/api-hooks/useFetchQuestionsWithOAuth';

export default function NewGameForm() {
  const { cleanQuestions, queries, setQueries, cleanWildCards } = useBoundStore(
    (state) => state,
  );
  const [nowQueries, setNowQueries] = useState(queries);
  const [shouldFetch, setShouldFetch] = useState(false);
  const router = useRouter();
  const dialog = useRef(null);

  const cate = nowQueries.categories.map(
    (cat) => categoriesJSON.find((c) => c.id === cat).name,
  );
  const { questions: fetchedQuestions } = useFetchQuestionsWithOAuth(
    cate,
    nowQueries.infinitymode ? 5 : nowQueries.questions,
    shouldFetch,
  );

  useEffect(() => setNowQueries(queries), [queries]);

  useEffect(() => {
    if (fetchedQuestions.length > 0) {
      useBoundStore.setState({ questions: fetchedQuestions });
    }
  }, [fetchedQuestions]);

  useEffect(() => {
    if (router.isReady && router.pathname === '/play') {
      setQueries(queryValidator(router.query));
    }
  }, [router.isReady]);

  function handleInputs(e) {
    if (e.target.name === 'infinitymode' || e.target.name === 'timemode') {
      e.target.checked ? playSound('pop-up-on') : playSound('pop-up-off');
      return setNowQueries({
        ...nowQueries,
        [e.target.name]:
          e.target.name === 'infinitymode'
            ? !e.target.checked
            : e.target.checked,
      });
    }

    if (e.target.name === 'categories') {
      e.target.checked ? playSound('pop-up-on') : playSound('pop-up-off');
      return setNowQueries({
        ...nowQueries,
        [e.target.name]: e.target.checked
          ? [...nowQueries.categories, e.target.value]
          : nowQueries.categories.filter((cat) => cat !== e.target.value),
      });
    }

    playSound('pop');
    setNowQueries({ ...nowQueries, [e.target.name]: e.target.value });
  }

  function handleSubmit(e) {
    e.preventDefault();
    cleanQuestions();
    cleanWildCards();

    const query = Object.keys(nowQueries)
      .map((key) => `${key}=${nowQueries[key]}`)
      .join('&');
    setQueries(queryValidator(nowQueries));

    // Trigger the fetch
    setShouldFetch(true);

    router.push({ pathname: '/play', query });

    closeDialog();
  }

  function clickOutsideDialog(e) {
    const rect = dialog.current.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    ) {
      closeDialog();
    }
  }

  function closeDialog() {
    playSound('pop-down');
    dialog.current.classList.add('hide');
    function handleAnimationEnd() {
      dialog.current.classList.remove('hide');
      dialog.current.close();
      dialog.current.removeEventListener('animationend', handleAnimationEnd);
    }
    dialog.current.addEventListener('animationend', handleAnimationEnd);
  }

  return (
    <dialog
      ref={dialog}
      onClick={(e) => clickOutsideDialog(e)}
      id="newGameDialog"
      className="fixed w-5/6 px-8 m-0 -translate-x-1/2 -translate-y-1/2 bg-white rounded-md top-1/2 sm:w-fit left-1/2 text-slate-900 backdrop-blur-lg py-9 md:px-11">
      <button
        className="absolute text-3xl transition-all top-2 right-2 hover:scale-110"
        onClick={closeDialog}>
        <IoCloseSharp />
      </button>

      <form onSubmit={(e) => e.preventDefault()}>
        <div className="flex flex-col gap-4 mb-4 sm:flex-row sm:gap-8 md:mb-8">
          <JsxForm handleInputs={handleInputs} nowQueries={nowQueries} />
        </div>

        <button
          type="submit"
          className="w-full px-6 py-3 tracking-widest uppercase btn-primary"
          onClick={(e) => handleSubmit(e)}>
          New game
        </button>
      </form>
    </dialog>
  );
}
