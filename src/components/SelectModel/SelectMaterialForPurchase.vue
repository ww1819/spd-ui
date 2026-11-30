<template>
  <div v-show="show" class="local-modal-mask material-for-purchase-select-modal">
    <div class="local-modal-content">
      <div class="modal-header">
        <div class="modal-title">选择耗材产品</div>
        <el-button size="small" @click="handleClose" class="close-btn">关闭</el-button>
      </div>
      <div class="modal-body">
        <div class="material-filter-query-card">
          <el-form
            :model="queryParams"
            ref="queryForm"
            :inline="true"
            v-show="showSearch"
            label-width="0"
            size="small"
            class="query-form query-form-compact-fields"
          >
            <el-row :gutter="12" class="query-form-row">
              <el-col :span="6">
                <el-form-item label="产品编码" prop="code" label-width="100px">
                  <el-input
                    v-model="queryParams.code"
                    placeholder="产品编码"
                    clearable
                    size="small"
                    @keyup.enter.native="handleQuery"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="6">
                <el-form-item label="供应商" prop="supplierId" label-width="100px">
                  <SelectSupplier v-model="queryParams.supplierId" />
                </el-form-item>
              </el-col>
              <el-col :span="6">
                <el-form-item label="品牌" prop="brand" label-width="100px">
                  <el-input
                    v-model="queryParams.brand"
                    placeholder="品牌"
                    clearable
                    size="small"
                    @keyup.enter.native="handleQuery"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="6" />
            </el-row>
            <el-row :gutter="12" class="query-form-row">
              <el-col :span="6">
                <el-form-item label="产品名称" prop="name" label-width="100px">
                  <el-input
                    v-model="queryParams.name"
                    placeholder="产品名称"
                    clearable
                    size="small"
                    @keyup.enter.native="handleQuery"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="6">
                <el-form-item label="规格" prop="speci" label-width="100px">
                  <el-input
                    v-model="queryParams.speci"
                    placeholder="规格"
                    clearable
                    size="small"
                    @keyup.enter.native="handleQuery"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="12" />
            </el-row>
          </el-form>
        </div>

        <div class="material-filter-between-actions">
          <el-button type="primary" icon="el-icon-search" size="small" @click="handleQuery">搜索</el-button>
          <el-button icon="el-icon-refresh" size="small" @click="resetQuery">重置</el-button>
          <el-button size="small" @click="handleClose" style="margin-left: 12px;">取 消</el-button>
          <el-button type="primary" size="small" @click="checkBtn">确 定</el-button>
        </div>

        <div class="material-filter-table-section">
          <el-table
            ref="singleTable"
            v-loading="loading"
            class="material-filter-detail-table"
            :data="materialList"
            :row-class-name="rowMaterialIndex"
            @selection-change="handleSelectionChange"
            height="calc(55vh)"
            border
            :cell-style="{ padding: '8px 4px' }"
          >
            <el-table-column type="selection" fixed="left" width="50" align="center" />
            <el-table-column label="序号" fixed="left" align="center" width="60" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                {{ (queryParams.pageNum - 1) * queryParams.pageSize + scope.$index + 1 }}
              </template>
            </el-table-column>
            <el-table-column label="产品编码" align="center" prop="code" width="130" show-overflow-tooltip resizable />
            <el-table-column label="产品名称" align="center" prop="name" width="150" show-overflow-tooltip resizable />
            <el-table-column label="规格" align="center" prop="speci" width="120" show-overflow-tooltip resizable />
            <el-table-column label="型号" align="center" prop="model" width="120" show-overflow-tooltip resizable />
            <el-table-column label="单位" align="center" width="80" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span>{{ (scope.row.fdUnit && scope.row.fdUnit.unitName) || (scope.row.unit && scope.row.unit.unitName) || (scope.row.unit && scope.row.unit.name) || '--' }}</span>
              </template>
            </el-table-column>
            <el-table-column label="单价" align="center" width="100" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span v-if="scope.row.price || scope.row.prince">¥{{ formatPrice(scope.row.price || scope.row.prince) }}</span>
                <span v-else>--</span>
              </template>
            </el-table-column>
            <el-table-column label="供应商" align="center" prop="supplier.name" width="160" show-overflow-tooltip resizable />
            <el-table-column label="生产厂家" align="center" width="160" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span>{{ (scope.row.fdFactory && scope.row.fdFactory.factoryName) || scope.row.producer || '--' }}</span>
              </template>
            </el-table-column>
            <el-table-column label="注册证号" align="center" width="150" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span>{{ scope.row.registerNo || scope.row.register_no || '--' }}</span>
              </template>
            </el-table-column>
            <el-table-column label="计费" align="center" width="100" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span>{{ scope.row.isBilling == '1' || scope.row.isBilling == 1 ? '是' : '否' }}</span>
              </template>
            </el-table-column>
            <el-table-column label="品牌" align="center" prop="brand" width="120" show-overflow-tooltip resizable />
            <el-table-column label="备注" align="center" prop="remark" width="150" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span>{{ scope.row.remark || '--' }}</span>
              </template>
            </el-table-column>
          </el-table>

          <pagination
            :total="total"
            :page.sync="queryParams.pageNum"
            :limit.sync="queryParams.pageSize"
            @pagination="handlePagination"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { listMaterialDeptSafe } from "@/api/foundation/material";
import { listFixedNumberForPurchase } from "@/api/monitoring/fixedNumber";
import { matchMaterialKeyword, normalizeMaterialSearchKeyword } from "@/utils/materialSearch";
/** 科室场景用低敏供应商接口 listDeptSafe，避免依赖 foundation:supplier:list */
import SelectSupplier from "@/components/SelectModel/SelectSupplierDept";

export default {
  name: "SelectMaterialForPurchase",
  components: { SelectSupplier },
  props: {
    DialogComponentShow: Boolean,
    warehouseValue: [Number, String],
    excludeMaterialIds: {
      type: Array,
      default: () => []
    },
    /** 高值/低值过滤：1高值 2低值 */
    isGzValue: {
      type: [String, Number],
      default: null
    }
  },
  data() {
    return {
      show: false,
      loading: false,
      selectRow: [],
      ids: [],
      single: true,
      multiple: true,
      showSearch: true,
      total: 0,
      materialList: [],
      title: "",
      open: false,
      queryParams: {
        pageNum: 1,
        pageSize: 20,
        code: null,
        name: null,
        speci: null,
        supplierId: null,
        brand: null
      },
      form: {},
      allFilteredMaterials: [],
      selectedRowMap: {}
    };
  },
  watch: {
    DialogComponentShow(newVal) {
      this.show = newVal;
      if (newVal) {
        this.selectedRowMap = {};
        this.selectRow = [];
        this.queryParams.pageNum = 1;
        this.getList();
      }
    },
    warehouseValue(newVal) {
      this.getList();
    },
    excludeMaterialIds() {
      this.getList();
    }
  },
  mounted() {
    this.show = this.DialogComponentShow;
    this.getList();
  },
  created() {},
  methods: {
    getRowKey(row) {
      if (!row || row.id == null) return null;
      return String(row.id);
    },
    restorePageSelection() {
      if (!this.$refs.singleTable || !this.materialList || this.materialList.length === 0) {
        return;
      }
      this.$refs.singleTable.clearSelection();
      this.materialList.forEach(row => {
        const key = this.getRowKey(row);
        if (key && this.selectedRowMap[key]) {
          this.$refs.singleTable.toggleRowSelection(row, true);
        }
      });
    },
    buildPurchaseQueryParams() {
      const q = {
        warehouseId: this.warehouseValue,
        pageNum: this.queryParams.pageNum,
        pageSize: this.queryParams.pageSize
      };
      const name = normalizeMaterialSearchKeyword(this.queryParams.name);
      const code = normalizeMaterialSearchKeyword(this.queryParams.code);
      const speci = normalizeMaterialSearchKeyword(this.queryParams.speci);
      if (name) {
        q.materialName = name;
      } else if (code) {
        q.materialName = code;
      }
      if (code && name) {
        q.materialCode = code;
      }
      if (speci) {
        q.materialSpeci = speci;
      }
      if (this.excludeMaterialIds && this.excludeMaterialIds.length > 0) {
        q.excludeMaterialIds = this.excludeMaterialIds.join(",");
      }
      if (this.isGzValue != null && this.isGzValue !== '') {
        q.isGz = String(this.isGzValue);
      }
      return q;
    },
    buildDeptSafeQueryParams() {
      const name = normalizeMaterialSearchKeyword(this.queryParams.name);
      const code = normalizeMaterialSearchKeyword(this.queryParams.code);
      const speci = normalizeMaterialSearchKeyword(this.queryParams.speci);
      const params = { onlyEnabled: true };
      if (name) {
        params.name = name;
      } else if (code) {
        params.name = code;
      }
      if (speci) {
        params.speci = speci;
      }
      return params;
    },
    handlePagination({ page, limit }) {
      if (page != null) this.queryParams.pageNum = page;
      if (limit != null) this.queryParams.pageSize = limit;
      this.getList();
    },
    getList() {
      this.loading = true;
      if (this.warehouseValue) {
        listFixedNumberForPurchase(this.buildPurchaseQueryParams())
          .then(response => {
            const rows = response.rows || [];
            this.total = response.total != null ? Number(response.total) : rows.length;
            this.allFilteredMaterials = rows;
            this.materialList = rows.slice();
            this.loading = false;
          this.$nextTick(() => this.restorePageSelection());
          })
          .catch(() => {
            this.loading = false;
          });
        return;
      }
      listMaterialDeptSafe(this.buildDeptSafeQueryParams())
        .then(response => {
          let materialList = Array.isArray(response) ? response : [];
          const code = normalizeMaterialSearchKeyword(this.queryParams.code);
          const name = normalizeMaterialSearchKeyword(this.queryParams.name);
          const brand = normalizeMaterialSearchKeyword(this.queryParams.brand);
          const supplierId = this.queryParams.supplierId;
          materialList = materialList.filter(item => {
            const okCode = !code || matchMaterialKeyword(item, code);
            const okName = !name || matchMaterialKeyword(item, name);
            const okBrand = !brand || matchMaterialKeyword(item, brand);
            const okSupplier = !supplierId || String(item.supplierId) === String(supplierId);
            return okCode && okName && okBrand && okSupplier;
          });
          const excludes = new Set((this.excludeMaterialIds || []).map(id => String(id)));
          materialList = materialList.filter(item => !excludes.has(String(item.id)));
          this.allFilteredMaterials = materialList;
          this.total = materialList.length;
          const start = (this.queryParams.pageNum - 1) * this.queryParams.pageSize;
          const end = start + this.queryParams.pageSize;
          this.materialList = materialList.slice(start, end);
          this.loading = false;
          this.$nextTick(() => this.restorePageSelection());
        })
        .catch(() => {
          this.loading = false;
        });
    },
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    resetQuery() {
      this.resetForm("queryForm");
      this.handleQuery();
    },
    handleSelectionChange(val) {
      const pageKeys = (this.materialList || [])
        .map(row => this.getRowKey(row))
        .filter(Boolean);
      pageKeys.forEach(key => {
        if (this.selectedRowMap[key]) {
          delete this.selectedRowMap[key];
        }
      });
      (val || []).forEach(row => {
        const key = this.getRowKey(row);
        if (key) {
          this.selectedRowMap[key] = row;
        }
      });
      this.selectRow = Object.values(this.selectedRowMap);
    },
    handleClose() {
      this.show = false;
      this.selectedRowMap = {};
      this.selectRow = [];
      this.$emit("closeDialog");
    },
    checkBtn() {
      if (!this.selectRow || this.selectRow.length === 0) {
        this.$message({ message: "请先选择耗材产品", type: "warning" });
        return;
      }
      this.$emit("selectData", this.selectRow);
      this.handleClose();
    },
    rowMaterialIndex({ row, rowIndex }) {
      row.index = (this.queryParams.pageNum - 1) * this.queryParams.pageSize + rowIndex + 1;
    },
    handleDeleteRow(index) {
      this.materialList.splice(index, 1);
      this.total = this.materialList.length;
    }
  }
};
</script>

<style scoped>
.local-modal-mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.4);
  z-index: 3000;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
  overflow: hidden;
}

.local-modal-content {
  background: #fff;
  width: 100%;
  height: 100vh;
  max-height: 100vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
  border-bottom: 1px solid #ebeef5;
  background: #f5f7fa;
  flex-shrink: 0;
  min-height: 48px;
}

.modal-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}

.close-btn {
  border: none;
  background: transparent;
}

.close-btn:hover {
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
}

.modal-body {
  flex: 1;
  overflow-y: auto;
  overflow-x: auto;
  padding: 6px 20px 16px;
  background: #fff;
}

.material-filter-table-section {
  margin-left: -20px;
  margin-right: -20px;
  width: calc(100% + 40px);
  box-sizing: border-box;
}

.material-filter-detail-table {
  width: 100% !important;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  margin-bottom: 12px;
}

::v-deep .material-filter-detail-table .el-table__body-wrapper {
  overflow-x: auto;
  overflow-y: auto;
}

::v-deep .material-filter-detail-table th {
  background-color: #ebeef5 !important;
  color: #606266;
  font-weight: 600;
  height: 50px;
  padding: 8px 0;
  border-bottom: 1px solid #ebeef5;
}

::v-deep .material-filter-detail-table td {
  padding: 12px 0;
  color: #606266;
  border-bottom: 1px solid #ebeef5;
}

::v-deep .material-filter-detail-table tr:hover > td {
  background-color: #f5f7fa !important;
  transition: all 0.3s;
}

.material-filter-query-card {
  margin-left: -20px;
  margin-right: -20px;
  width: calc(100% + 40px);
  box-sizing: border-box;
  padding: 8px 16px 8px;
  margin-bottom: 0;
  background: #fff;
  border: 1px solid #c0c4cc;
  border-radius: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.material-filter-query-card .query-form-row + .query-form-row {
  margin-top: 10px;
}

.material-filter-between-actions {
  margin-left: -20px;
  margin-right: -20px;
  width: calc(100% + 40px);
  box-sizing: border-box;
  padding: 8px 16px;
  margin-top: 0;
  margin-bottom: 0;
  text-align: left;
}

.query-form {
  background: transparent;
  padding: 0;
  margin: 0;
  border-radius: 0;
  box-shadow: none;
}

.query-form .el-form-item {
  margin-bottom: 0;
}

.query-form .el-form-item__label {
  line-height: 36px;
  padding-right: 8px;
}

.query-form-row {
  margin-bottom: 0 !important;
}

::v-deep .query-form-compact-fields .el-input,
::v-deep .query-form-compact-fields .el-select {
  width: 220px !important;
  max-width: 220px !important;
}

::v-deep .query-form-compact-fields .el-select .el-input {
  width: 100% !important;
  max-width: 100% !important;
  min-height: 36px !important;
}

::v-deep .query-form-compact-fields .el-input__inner,
::v-deep .query-form-compact-fields .el-select .el-input__inner,
::v-deep .query-form-compact-fields .el-range-editor.el-input__inner {
  height: 36px !important;
  min-height: 36px !important;
  line-height: 36px !important;
  font-size: 13px !important;
  box-sizing: border-box;
}

::v-deep .query-form-compact-fields .el-input__icon {
  line-height: 36px !important;
}

::v-deep .query-form-compact-fields.el-form--inline .el-form-item {
  vertical-align: middle;
}

.material-for-purchase-select-modal ::v-deep .material-filter-table-section .pagination-container {
  padding: 8px 16px 12px;
}
</style>
