export function createCrudService(model) {
  return {
    primaryKey: model.primaryKey,

    list(options) {
      return model.findAll(options);
    },

    getById(key) {
      return model.findByPrimaryKey(key);
    },

    create(data) {
      return model.create(data);
    },

    update(key, data) {
      return model.updateByPrimaryKey(key, data);
    },

    remove(key) {
      return model.deleteByPrimaryKey(key);
    },
  };
}
