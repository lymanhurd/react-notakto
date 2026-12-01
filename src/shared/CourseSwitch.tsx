/** The two arcs of the site. The main page is the games; /computing/ is Computing in the Small. */
export type Course = 'games' | 'computing';

const COURSES: { id: Course; title: string; href: string }[] = [
  { id: 'games', title: 'The Mathematics of Games', href: '/' },
  { id: 'computing', title: 'Computing in the Small', href: '/computing/' },
];

/**
 * Switch between the two course landing pages, shown in each page's brand header.
 * The current course is marked with aria-current so screen readers announce it.
 */
const CourseSwitch = ({ current }: { current: Course }) => (
  <nav className="course-switch" aria-label="Courses">
    {COURSES.map(course => (
      <a
        key={course.id}
        href={course.href}
        aria-current={course.id === current ? 'page' : undefined}
        data-umami-event="course-switch"
        data-umami-event-course={course.id}
      >
        {course.title}
      </a>
    ))}
  </nav>
);

export default CourseSwitch;
