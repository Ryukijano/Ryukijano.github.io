/** Every drawing by its id, each fetched only when it is wanted. */
const scenes = import.meta.glob('./scenes/*.js', { import: 'default' });

export const fetchScene = (id) => scenes[`./scenes/${id}.js`]();

/** The still the build prints from the same program, one for each stock. */
export const stillSrc = (id, stock, small) => `/assets/drawings/${id}-${stock}${small ? '-small' : ''}.svg`;
