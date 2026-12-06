<template>
  <el-select 
    v-model="location" 
    filterable
    :filter-method="filterMethod"
    clearable
    placeholder="请选择货位"
    :disabled="value2"
    no-data-text="无法选择"
    no-match-text="无法选择"
    style="width: 100%"
  >
    <el-option
      v-for="item in locationOptions"
      :key="item.locationId"
      :label="item.locationName"
      :value="item.locationId"
    ></el-option>
  </el-select>
</template>

<script>
import { listLocationAll } from "@/api/foundation/location";

export default {
  props: ['value', 'value2'],
  data() {
    return {
      locationOptions: [],
      allLocationOptions: []
    }
  },
  computed: {
    location: {
      get() {
        return this.value;
      },
      set(val) {
        this.$emit('input', val);
      }
    }
  },
  created() {
    this.getList();
  },
  methods: {
    optionsWithSelectedOnly() {
      const all = this.allLocationOptions || [];
      if (this.value == null || this.value === '') return [];
      const hit = all.find(item => String(item.locationId) === String(this.value));
      return hit ? [hit] : [];
    },
    /** 查询货位列表 */
    getList() {
      listLocationAll().then(response => {
        this.allLocationOptions = response || [];
        this.locationOptions = this.optionsWithSelectedOnly();
      });
    },
    filterMethod(query) {
      if (!query || !String(query).trim()) {
        this.locationOptions = this.optionsWithSelectedOnly();
        return;
      }
      const q = String(query).trim().toUpperCase();
      this.locationOptions = (this.allLocationOptions || []).filter(item => {
        const name = String(item.locationName || '').toUpperCase();
        const code = String(item.locationCode || item.code || '').toUpperCase();
        return name.includes(q) || code.includes(q);
      });
    }
  }
}
</script>

