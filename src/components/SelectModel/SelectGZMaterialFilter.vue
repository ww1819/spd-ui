<template>
  <div v-show="show" class="local-modal-mask gz-material-filter-select-modal">
    <div class="local-modal-content">
      <div class="modal-header">
        <div class="modal-title">耗材明细</div>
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
                <el-form-item label="供应商" prop="supplierId" label-width="100px">
                  <SelectSupplier v-model="queryParams.supplierId" :value2="isDisabled" />
                </el-form-item>
              </el-col>
              <el-col :span="6">
                <el-form-item label="耗材" prop="name" label-width="100px">
                  <el-input
                    v-model="queryParams.name"
                    placeholder="产品编码、名称或首字母"
                    clearable
                    size="small"
                    @keyup.enter.native="handleQuery"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="6">
                <el-form-item label="生产厂家" prop="factoryKeyword" label-width="100px">
                  <el-input
                    v-model="queryParams.factoryKeyword"
                    placeholder="厂家名称或首字母"
                    clearable
                    size="small"
                    @keyup.enter.native="handleQuery"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="6">
                <el-form-item label="UDI" prop="udiNo" label-width="100px">
                  <el-input
                    v-model="queryParams.udiNo"
                    placeholder="UDI码"
                    clearable
                    size="small"
                    @keyup.enter.native="handleQuery"
                  />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row :gutter="12" class="query-form-row">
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
              <el-col :span="18" />
            </el-row>
          </el-form>
        </div>

        <div class="material-filter-between-actions">
          <el-button type="primary" icon="el-icon-search" size="small" @click="handleQuery">搜索</el-button>
          <el-button icon="el-icon-refresh" size="small" @click="resetQuery">重置</el-button>
          <el-button size="small" @click="handleClose" style="margin-left: 12px;">取 消</el-button>
          <el-button type="primary" size="small" @click="checkMaterialBtn">确 定</el-button>
        </div>

        <div class="material-filter-table-section">
          <el-table
            ref="singleTable"
            v-loading="loading"
            class="material-filter-detail-table"
            :data="materialList"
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
            <el-table-column label="产品名称" align="center" prop="name" width="140" show-overflow-tooltip resizable />
            <el-table-column label="规格" align="center" prop="speci" width="100" show-overflow-tooltip resizable />
            <el-table-column label="型号" align="center" prop="model" width="100" show-overflow-tooltip resizable />
            <el-table-column label="单位" align="center" prop="fdUnit.unitName" width="80" show-overflow-tooltip resizable />
            <el-table-column label="价格" align="center" prop="price" width="90" show-overflow-tooltip resizable />
            <el-table-column label="生产厂家" align="center" prop="fdFactory.factoryName" width="140" show-overflow-tooltip resizable />
            <el-table-column label="供应商" align="center" prop="supplier.name" width="140" show-overflow-tooltip resizable />
            <el-table-column label="库房分类" align="center" prop="fdWarehouseCategory.warehouseCategoryName" width="120" show-overflow-tooltip resizable />
            <el-table-column label="财务分类" align="center" prop="fdFinanceCategory.financeCategoryName" width="120" show-overflow-tooltip resizable />
            <el-table-column label="UDI码" align="center" prop="udiNo" width="150" show-overflow-tooltip resizable />
            <el-table-column label="注册证号" align="center" prop="registerNo" width="140" show-overflow-tooltip resizable />
            <el-table-column label="注册证有效期" align="center" prop="periodDate" width="120" show-overflow-tooltip resizable />
            <el-table-column label="包装规格" align="center" prop="packageSpeci" width="100" show-overflow-tooltip resizable />
            <el-table-column label="材质" align="center" prop="quality" width="100" show-overflow-tooltip resizable />
            <el-table-column label="储存方式" align="center" prop="isWay" width="100" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <dict-tag v-if="scope.row.isWay" :options="dict.type.way_status" :value="scope.row.isWay" />
                <span v-else>--</span>
              </template>
            </el-table-column>
            <el-table-column label="高值" align="center" prop="isGz" width="72" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <dict-tag v-if="scope.row.isGz != null && scope.row.isGz !== ''" :options="dict.type.is_yes_no" :value="scope.row.isGz" />
                <span v-else>--</span>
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
import SelectSupplier from "@/components/SelectModel/SelectSupplier";
import { listMaterial, listMaterialDeptSafe } from "@/api/foundation/material";
import { isForbiddenError } from "@/utils/requestFallback";

export default {
  name: "SelectGZMaterialFilter",
  components: { SelectSupplier },
  dicts: ["way_status", "is_yes_no"],
  props: ["DialogComponentShow", "supplierValue", "warehouseValue"],
  data() {
    return {
      show: false,
      loading: false,
      selectRow: [],
      isShow: true,
      isDisabled: true,
      ids: [],
      single: true,
      multiple: true,
      showSearch: true,
      total: 0,
      materialList: [],
      unitOptions: [],
      title: "",
      open: false,
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        code: undefined,
        name: undefined,
        factoryKeyword: undefined,
        udiNo: undefined,
        supplierId: undefined,
        speci: undefined,
        model: undefined,
        price: undefined,
        isGz: "1"
      },
      fixedNumberMaterialIds: [],
      form: {},
      selectedRowMap: {}
    };
  },
  mounted() {
    this.show = this.DialogComponentShow;
    this.queryParams.supplierId = this.supplierValue;
    if (this.warehouseValue) {
      this.loadFixedNumberMaterials(this.warehouseValue);
    }
    this.getList();
  },
  watch: {
    DialogComponentShow(newVal) {
      this.show = newVal;
      if (newVal) {
        this.selectedRowMap = {};
        this.selectRow = [];
        this.queryParams.pageNum = 1;
        this.queryParams.supplierId = this.supplierValue;
        if (this.warehouseValue) {
          this.loadFixedNumberMaterials(this.warehouseValue);
        }
        this.getList();
      }
    }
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
    handlePagination({ page, limit }) {
      if (page != null) this.queryParams.pageNum = page;
      if (limit != null) this.queryParams.pageSize = limit;
      this.getList();
    },
    loadDeptSafeMaterials() {
      this.queryParams.isGz = "1";
      this.queryParams.isFollow = undefined;
      return listMaterialDeptSafe(this.queryParams)
        .then(response => {
          let materials = Array.isArray(response) ? response : [];
          if (this.warehouseValue && this.fixedNumberMaterialIds.length > 0) {
            materials = materials.filter(material => this.fixedNumberMaterialIds.includes(material.id));
          }
          this.materialList = materials;
          this.total = materials.length;
          this.loading = false;
          this.$nextTick(() => this.restorePageSelection());
        });
    },
    getList() {
      this.loading = true;
      // 备货验收/高值单：仅查高值耗材（is_gz=1）；勿再加 is_follow，否则与「跟台」双重过滤易无数据
      this.queryParams.isGz = "1";
      this.queryParams.isFollow = undefined;
      listMaterial(this.queryParams)
        .then(response => {
          let materials = response.rows || [];
          if (this.warehouseValue && this.fixedNumberMaterialIds.length > 0) {
            materials = materials.filter(material => this.fixedNumberMaterialIds.includes(material.id));
          }
          this.materialList = materials;
          this.total = response.total != null ? Number(response.total) : materials.length;
          this.loading = false;
          this.$nextTick(() => this.restorePageSelection());
        })
        .catch(err => {
          if (isForbiddenError(err)) {
            this.loadDeptSafeMaterials().catch(() => {
              this.loading = false;
            });
            return;
          }
          this.loading = false;
        });
    },
    loadFixedNumberMaterials(warehouseId) {
      if (!warehouseId) {
        this.fixedNumberMaterialIds = [];
        return;
      }
      try {
        const storageKey = `fixedNumber_1_${warehouseId}`;
        const savedData = localStorage.getItem(storageKey);
        if (savedData) {
          const fixedNumberList = JSON.parse(savedData);
          this.fixedNumberMaterialIds = fixedNumberList
            .filter(item => item.material && item.material.id)
            .map(item => item.material.id)
            .filter(id => id);
        } else {
          this.fixedNumberMaterialIds = [];
        }
      } catch (error) {
        console.error("加载定数监测数据失败:", error);
        this.fixedNumberMaterialIds = [];
      }
    },
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    resetQuery() {
      this.resetForm("queryForm");
      this.queryParams.supplierId = this.supplierValue;
      this.queryParams.name = undefined;
      this.queryParams.factoryKeyword = undefined;
      this.queryParams.udiNo = undefined;
      this.queryParams.isGz = "1";
      this.queryParams.isFollow = undefined;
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
    checkMaterialBtn() {
      if (!this.selectRow || this.selectRow.length === 0) {
        this.$message({ message: "请先选择数据", type: "warning" });
        return;
      }
      this.$emit("selectData", this.selectRow);
      this.handleClose();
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

::v-deep .material-filter-detail-table .el-table__body-wrapper::-webkit-scrollbar {
  width: 3px !important;
  height: 6px !important;
  transition: width 0.2s ease, height 0.2s ease;
}

::v-deep .material-filter-detail-table .el-table__body-wrapper:hover::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}

::v-deep .material-filter-detail-table .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 6px !important;
  transition: height 0.2s ease;
}

::v-deep .material-filter-detail-table .el-table__body-wrapper:hover::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

::v-deep .material-filter-detail-table .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

::v-deep .material-filter-detail-table .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #c0c4cc;
  border-radius: 4px;
}

::v-deep .material-filter-detail-table .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #909399;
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

.gz-material-filter-select-modal ::v-deep .material-filter-table-section .pagination-container {
  padding: 8px 16px 12px;
}
</style>
