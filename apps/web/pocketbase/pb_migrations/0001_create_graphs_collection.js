/// <reference path="../pb_data/types.d.ts" />

// Creates the `graphs` collection used for cloud sync. PocketBase runs this
// automatically on `pocketbase serve` (and on `pocketbase migrate up`).
//
// Every rule is owner-scoped: a signed-in user can only touch their own rows.
migrate((app) => {
  // `_superusers` is also an auth-type collection — target `users` explicitly.
  const authCollection = app
    .findAllCollections()
    .find((collection) => collection.type === 'auth' && collection.name === 'users')

  if (!authCollection) {
    throw new Error('No PocketBase auth collection found — create users first.')
  }

  const collection = new Collection({
    name: 'graphs',
    type: 'base',
    fields: [
      {
        name: 'user',
        type: 'relation',
        required: true,
        collectionId: authCollection.id,
        maxSelect: 1,
        cascadeDelete: true,
      },
      { name: 'slug', type: 'text', required: true },
      { name: 'title', type: 'text' },
      { name: 'description', type: 'text' },
      { name: 'nodes', type: 'json' },
      { name: 'connections', type: 'json' },
      { name: 'view', type: 'json' },
      { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
      { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
    ],
    indexes: [
      'CREATE UNIQUE INDEX idx_graphs_user_slug ON graphs (user, slug)',
    ],
    listRule: 'user = @request.auth.id',
    viewRule: 'user = @request.auth.id',
    createRule: 'user = @request.auth.id',
    updateRule: 'user = @request.auth.id',
    deleteRule: 'user = @request.auth.id',
  })

  return app.save(collection)
}, (app) => {
  try {
    return app.delete(app.findCollectionByNameOrId('graphs'))
  } catch {
    return null
  }
})
